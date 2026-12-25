// Quello che il telefono fa sentire mentre si gioca con URBIOS: solo la vibrazione, dove esiste (iPhone non l'ha). Niente suoni.
// `senti(nome, forza 0..1)` lo chiamano i momenti (`mondo/momenti/`); un nome che non c'è non fa niente.
const MS = {
    pop: () => 8, urto: (f) => 5 + 13 * f, pelo: () => 3, scossa: () => [12, 40, 8, 40, 12, 40, 8], soffio: () => 4, scoppio: () => 40, tira: () => 3, stacca: () => 20,
    goccia: () => 3, tratto: () => 2, vita: () => 15, fuga: () => 4, preso: () => 20, ospite: () => 25, fine: () => 12,
};
const orecchie = new Set();
const lungo = (p) => (Array.isArray(p) ? p[0] + 1 : p);
let quando = -1e9, ultimo = 0;

const vibra = (p) => { try { navigator.vibrate?.(p); } catch { /* non c'è, o non si può */ } };
export const senti = (nome, forza = .5) => {
    if (!Object.hasOwn(MS, nome)) return;
    orecchie.forEach((f) => f(nome));
    const p = MS[nome](Math.min(1, Math.max(0, forza))), ora = Date.now();
    if (ora - quando < 40 && lungo(p) <= ultimo) return;   // mai un ronzio: tra due colpetti vicini passa solo il più forte
    quando = ora; ultimo = lungo(p);
    vibra(Array.isArray(p) ? p : Math.round(p));
};
// si smette di giocare
export const zitti = () => vibra(0);
// chi vuole sapere cosa succede (l'annuncio dell'ospite per chi usa il lettore di schermo). Restituisce come smettere
export const ascolta = (f) => { orecchie.add(f); return () => { orecchie.delete(f); }; };
