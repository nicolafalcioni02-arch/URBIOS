// Coda in uscita persistente (modello at-least-once, SEC-18/84/85/86). Stati: queued → sent → acked, oppure expired.
// Un messaggio resta in coda finché arriva la conferma APPLICATIVA (`ack`): cancellarlo dal broker non è una prova.
// Scade per ETÀ (7 giorni, come la finestra di accettazione), non per numero di tentativi: un invio fallito per rete
// assente non consuma nulla. Dopo un invio riuscito la copia successiva si allontana (5 min → 24 h).
// Lo stato è serializzabile (va cifrato altrove). Il tempo è iniettato (testabile).
const MAX_QUEUE = 1000;
export const TTL_MS = 7 * 24 * 3600_000;

export const createOutbox = ({ baseDelayMs = 5 * 60_000, maxDelayMs = 24 * 3600_000, retryDelayMs = 15_000, maxAttempts = Infinity, ttlMs = TTL_MS, maxBytes = 1024 * 1024 } = {}) => {
    const items = new Map();   // ref -> { ref, payload(Uint8Array), priority, state, attempts, nextAt, createdAt, volatile }
    const delay = (n) => Math.min(maxDelayMs, baseDelayMs * 2 ** Math.max(0, n - 1));
    // Scaduto: la conferma (`volatile`) si toglie; un documento resta come «non consegnato», senza più il contenuto.
    const expire = (now) => {
        for (const i of items.values()) {
            if (i.state === 'expired' || now - i.createdAt < ttlMs) continue;
            if (i.volatile) items.delete(i.ref); else { i.state = 'expired'; i.payload = new Uint8Array(0); }
        }
    };
    return {
        enqueue(ref, payload, { priority = 5, now, volatile = false }) {
            if (items.has(ref)) return false;               // idempotente
            if (items.size >= MAX_QUEUE) throw new Error('coda piena');
            if (payload.length > maxBytes) throw new Error('messaggio troppo grande');
            items.set(ref, { ref, payload, priority, state: 'queued', attempts: 0, nextAt: now, createdAt: now, volatile });
            return true;
        },
        // Messaggi da (re)inviare ora, per priorità (0 = più urgente) poi per età.
        due(now) {
            expire(now);
            return [...items.values()].filter((i) => i.state !== 'expired' && i.nextAt <= now && i.attempts < maxAttempts)
                .sort((a, b) => a.priority - b.priority || a.createdAt - b.createdAt);
        },
        // ok = false: il trasporto non l'ha preso, si riprova presto.
        markSent(ref, now, ok = true) {
            const i = items.get(ref); if (!i) return;
            if (!ok) { i.nextAt = now + retryDelayMs; return; }
            i.attempts++; i.state = 'sent'; i.nextAt = now + delay(i.attempts);
        },
        ack(ref) { return items.delete(ref); },              // conferma ricevuta ⇒ fine
        failed: () => [...items.values()].filter((i) => i.state === 'expired' || i.attempts >= maxAttempts).map((i) => i.ref),
        size: () => items.size,
        refs: () => [...items.keys()],
        snapshot: () => [...items.values()].map((i) => ({ ...i, payload: Array.from(i.payload) })),
        restore(arr) { items.clear(); for (const i of arr) items.set(i.ref, { ...i, payload: Uint8Array.from(i.payload) }); },
    };
};
