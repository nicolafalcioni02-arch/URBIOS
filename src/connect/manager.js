// Punto unico di controllo di connect/ per l'interfaccia. Leggero (nessuna dipendenza crittografica):
// il codice vero si carica con import() solo quando si passa a Online. Offline = nulla è in esecuzione.
let handle = null, handleUrl = null, wanted = null, lastStart = null, release = null;
let queue = Promise.resolve();
let state = { status: 'off', deviceId: null, persistStatus: null, error: null, code: null };
const listeners = new Set();
import { diProva } from './transport/services.js';
import { diary } from './help/diary.js';
const set = (s) => {
    if (s.status && s.status !== state.status) diary.record('stato', `${s.status}${s.code ? ' (' + s.code + ')' : ''}${s.error ? ': ' + s.error : ''}`);
    state = { ...state, ...s }; listeners.forEach((l) => l());
};

// Due finestre di URBIOS con la connettività accesa scriverebbero sullo stesso stato (chiavi e coda) e si
// cancellerebbero a vicenda gli invii: ne lavora una sola.
const claim = () => new Promise((resolve) => {
    const locks = globalThis.navigator && globalThis.navigator.locks;
    if (!locks) return resolve(() => {});
    locks.request('urbios-connect', { ifAvailable: true }, (lock) => {
        if (!lock) return resolve(null);
        return new Promise((free) => resolve(free));   // tenuto finché non si chiama free()
    }).catch(() => resolve(() => {}));                 // contesto senza Web Locks utilizzabili: si va avanti
});

const shutdown = async () => {
    const h = handle; handle = null; handleUrl = null;
    if (h) { try { await h.stop(); } catch { /* si spegne comunque */ } }
    if (release) { release(); release = null; }
};

// Porta lo stato reale a quello voluto. Le richieste si eseguono UNA alla volta: un «Blocca» arrivato mentre
// l'avvio è in corso spegne appena l'avvio finisce, invece di perdersi.
const apply = () => {
    queue = queue.then(async () => {
        const w = wanted;
        if (handle && (!w || (w.settings && w.settings.relayUrl) !== handleUrl)) await shutdown();   // spento o indirizzo cambiato
        if (!w) { if (state.status !== 'off') set({ status: 'off', deviceId: null, persistStatus: null, error: null, code: null }); return; }
        if (handle) {                                    // già acceso con lo stesso indirizzo: lo stato deve dirlo
            if (state.status !== 'on') set({ status: 'on', deviceId: handle.identity.deviceId, persistStatus: handle.persistStatus, error: null, code: null });
            return;
        }
        set({ status: 'starting', error: null, code: null });
        try {
            release = await claim();
            if (!release) throw new Error('La connettività è già attiva in un\'altra finestra di URBIOS: chiudila e ricarica questa.');
            const { startRuntime } = await import('./runtime.js');
            handle = await startRuntime({ settings: w.settings, deriveKey: w.deriveKey });
            handleUrl = w.settings.relayUrl;
            if (wanted === w) set({ status: 'on', deviceId: handle.identity.deviceId, persistStatus: handle.persistStatus });
        } catch (e) {
            if (release) { release(); release = null; }
            set({ status: 'error', error: e && e.message ? e.message : 'errore', code: (e && e.code) || null });
        }
    });
    return queue;
};

export const connectManager = {
    getState: () => state,
    api: () => handle,              // pairing / peers (solo se Online)
    subscribe: (l) => { listeners.add(l); return () => listeners.delete(l); },
    start({ settings, deriveKey }) { wanted = lastStart = diProva(settings && settings.relayUrl) ? null : { settings, deriveKey }; return apply(); },   // i servizi di prova restano spenti
    stop() { wanted = null; return apply(); },
    // Cancella TUTTI i dati di connessione di questo computer (identità, collegamenti, coda) e riparte. I pazienti vanno ricollegati.
    async resetData() {
        await this.stop();
        await new Promise((res, rej) => {
            const r = indexedDB.deleteDatabase('urbios-connect');
            r.onsuccess = () => res(); r.onerror = () => rej(r.error); r.onblocked = () => res();
        });
        set({ status: 'off', error: null, code: null });
        if (lastStart) await this.start(lastStart);
    },
};
