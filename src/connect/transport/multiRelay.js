// Più servizi di scambio INSIEME: si scrive su tutti e si legge da tutti; ne basta UNO funzionante. Un servizio che cade,
// che smette di conservare, o su cui qualcuno cancella i messaggi non ferma il collegamento. Su tutti va lo stesso blocco
// già cifrato e firmato; le copie doppie si scartano qui (e comunque l'anti-replay della busta).
import { sha256 } from '@noble/hashes/sha2.js';
import { b64u } from '../crypto/bytes.js';

// meno dell'attesa minima prima di un rinvio (5 min): la seconda copia si scarta, un rinvio voluto passa
const DEDUPE_MS = 2 * 60_000;

// parts = [{ host, relay }]
export const createMultiRelay = (parts, { lateMs = 4000, now = () => Date.now() } = {}) => {
    const recent = new Map();   // argomento|impronta -> quando è stato consegnato
    let late = new Map();       // argomento -> letti da un servizio lento quando si era già risposto (già tolti dal broker: non perderli)
    const first = async (jobs) => { try { return await Promise.any(jobs); } catch (e) { throw (e.errors && e.errors[0]) || e; } };
    const fetchOne = async (relay, topics) => {
        if (relay.fetchMany) return relay.fetchMany(topics);
        const out = new Map();
        for (const t of topics) out.set(t, await relay.fetchNew(t, ''));
        return out;
    };
    const unique = (topic, items) => {
        for (const [k, at] of recent) if (now() - at >= DEDUPE_MS) recent.delete(k);
        return items.filter((i) => {
            const k = `${topic}|${b64u.enc(sha256(i.data))}`;
            if (recent.has(k)) return false;
            recent.set(k, now());
            return true;
        }).sort((a, b) => (a.id < b.id ? -1 : 1));
    };
    const fetchMany = async (topics) => {
        const box = new Map(topics.map((t) => [t, late.get(t) || []]));
        for (const t of topics) late.delete(t);
        let open = true;
        const jobs = parts.map(({ relay }) => fetchOne(relay, topics).then((got) => {
            for (const [t, items] of got) {
                if (!items.length) continue;
                const to = open ? box : late;
                to.set(t, [...(to.get(t) || []), ...items]);
            }
        }));
        let failure = null;
        try {
            await first(jobs);
            let timer;                                  // gli altri hanno `lateMs`, poi ciò che portano va al giro dopo
            await Promise.race([Promise.allSettled(jobs), new Promise((r) => { timer = setTimeout(r, lateMs); })]);
            clearTimeout(timer);
        } catch (e) { failure = e; }
        open = false;
        if (failure && ![...box.values()].some((v) => v.length)) throw failure;
        return new Map(topics.map((t) => [t, unique(t, box.get(t))]));
    };
    return {
        put: (topic, bytes) => first(parts.map(({ relay }) => relay.put(topic, bytes))),
        fetchMany,
        fetchNew: async (topic) => (await fetchMany([topic])).get(topic),
        async check() {
            try { await first(parts.map(({ relay }) => relay.check())); }
            catch { throw new Error('Nessun servizio di scambio risponde: controlla la connessione a internet e riprova.'); }
        },
        health: () => Promise.all(parts.map(async ({ host, relay }) => ({ host, ok: await relay.check().then(() => true, () => false) }))),
    };
};
