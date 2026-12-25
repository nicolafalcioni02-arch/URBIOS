// I momenti di URBIOS: cosa esce oggi, in che ordine, con quale ospite. PURO: tutto dal giorno del telefono, niente da salvare.
const GIORNO = 86400000;
export const giornoDi = (adesso = Date.now()) => { const d = new Date(adesso); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / GIORNO); };   // cambia alla mezzanotte del telefono, anche con l'ora legale
// un dado che dà sempre gli stessi numeri per lo stesso seme (mulberry32)
export const dado = (seme) => { let a = seme >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const seme = (...n) => n.reduce((h, x) => Math.imul(h ^ (x + 0x9E3779B9), 0x01000193) ^ (h >>> 13), 0x811C9DC5) >>> 0;
const mescola = (v, r) => { const o = v.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };

// gesto: tocca, tieni, liscia, tira, lancia, disegna, segui, bagna · umore: vivo, buffo, calmo · facile = si capisce al primo tocco, può aprire il giro
export const MOMENTI = [
    { nome: 'palloncino', gesto: 'tieni', umore: 'buffo', facile: true },
    { nome: 'pluriball', gesto: 'tocca', umore: 'vivo', facile: true, calmo: true },
    { nome: 'rimbalza', gesto: 'lancia', umore: 'vivo' },
    { nome: 'spettina', gesto: 'liscia', umore: 'buffo', facile: true },
    { nome: 'disegna', gesto: 'disegna', umore: 'calmo', calmo: true },
    { nome: 'gelatina', gesto: 'tira', umore: 'buffo', facile: true },
    { nome: 'pesci', gesto: 'segui', umore: 'calmo' },
    { nome: 'germoglio', gesto: 'bagna', umore: 'calmo', calmo: true },
    { nome: 'fuochi', gesto: 'tocca', umore: 'vivo', facile: true },
    { nome: 'stagno', gesto: 'sfiora', umore: 'calmo', calmo: true },
    { nome: 'soffione', gesto: 'soffia', umore: 'calmo', calmo: true },
    { nome: 'mare-monte', gesto: 'scegli', umore: 'vivo' },
];
export const TERZO = 'germoglio';   // la cosa che cresce da un giorno all'altro sta sempre al terzo posto del primo giro
export const SETTE = 7;   // il germoglio nasce il lunedì e sboccia la domenica
export const VARIANTI = 3;
// l'unica domanda: un giorno ogni sette, solo nel primo giro e dal quarto posto in poi
export const DOMANDA = 'mare-monte';
export const chiede = (g) => g % 7 === seme(Math.floor(g / 7), 61) % 7;

// simili = stesso gesto, o due calmi attaccati, o tre dello stesso umore di fila
const simili = (o, i) => o[i].gesto === o[i - 1].gesto || (o[i].umore === 'calmo' && o[i - 1].umore === 'calmo') || (i > 1 && o[i].umore === o[i - 1].umore && o[i].umore === o[i - 2].umore);
// il primo del giro: a rotazione tra i facili, così non è mai quello di ieri (né, con 4 facili, dell'altro ieri)
const primoDi = (g, voci) => { const f = voci.filter((m) => m.facile); if (!f.length) return null; const ciclo = Math.floor(g / f.length), ord = (c) => mescola(f, dado(seme(c, 77))); const o = ord(ciclo), p = ord(ciclo - 1), i = ((g % f.length) + f.length) % f.length; if (f.length > 2 && o[0] === p[p.length - 1]) [o[0], o[1]] = [o[1], o[0]]; return o[i]; };

// l'ordine di un giro: 8 momenti, poi si torna da lei; il giro dopo si rimescola
export const giro = (g, quale = 0, { calmo = false, dopo = null } = {}) => {
    const voci = MOMENTI.filter((m) => (!calmo || m.calmo) && (m.nome !== DOMANDA || (quale === 0 && chiede(g)))), primo = quale === 0 && !calmo ? primoDi(g, voci) : null, terzo = quale === 0 ? voci.find((m) => m.nome === TERZO) : null, r = dado(seme(g, quale, 3));
    let meglio = null, peggio = Infinity;
    for (let k = 0; k < 2000 && peggio > 0; k++) {
        const o = mescola(voci.filter((m) => m !== primo && m !== terzo), r); if (primo) o.unshift(primo); if (terzo) o.splice(2, 0, terzo);
        let male = dopo && o[0].nome === dopo ? 9 : 0; for (let i = 1; i < o.length; i++) if (simili(o, i)) male++;
        const d = o.findIndex((m) => m.nome === DOMANDA); if (d >= 0 && d < 3) male += 9;
        if (male < peggio) { peggio = male; meglio = o; }
    }
    return meglio.map((m) => m.nome);
};

// l'ospite del giorno: un mazzo di `quanti`, tutti diversi prima di ricominciare. Il mazzo è in quattro mucchi, sempre nello
// stesso ordine, e si rimescola solo dentro il mucchio: così prima di rivederne uno passano almeno tre settimane (con 31)
export const ospiteDi = (g, quanti) => {
    const m = Math.floor(g / quanti), i = g - m * quanti, largo = Math.ceil(quanti / 4), da = Math.floor(i / largo) * largo;
    const mucchio = Array.from({ length: Math.min(largo, quanti - da) }, (_, k) => da + k);
    return mescola(mucchio, dado(seme(m, da, 11)))[i - da];
};
// dove si nasconde: uno dei momenti che lo sanno far uscire, mai lo stesso di ieri
export const TANE = ['pluriball', 'palloncino', 'disegna', 'spettina', 'gelatina'];
export const tanaDi = (g) => { const n = TANE.length, c = Math.floor(g / n), o = (k) => mescola(TANE, dado(seme(k, 23))), a = o(c); if (a[0] === o(c - 1)[n - 1]) [a[0], a[1]] = [a[1], a[0]]; return a[g - c * n]; };
// la cosa rara: ogni 7 giorni ne escono due, in giorni che cambiano e mai attaccati; tocca a uno dei primi quattro del giro
export const raraDi = (g) => {
    const s = Math.floor(g / 7), i = g - s * 7, r = dado(seme(s, 41)), a = Math.floor(r() * 3), b = a + 2 + Math.floor(r() * (5 - a - 1)); return i === a || i === Math.min(5, b);
};
export const variante = (g, nome) => { const k = MOMENTI.findIndex((m) => m.nome === nome); return (((g + Math.floor(g / VARIANTI) + k) % VARIANTI) + VARIANTI) % VARIANTI; };
// il germoglio: quale specie (una a settimana) e a che punto è (0 lunedì, 6 domenica: sbocciato). Cresce da solo, che si venga o no
export const germoglio = (g, specie = 6) => { const s = Math.floor((g + 3) / SETTE), eta = g + 3 - s * SETTE; return { specie: ((s % specie) + specie) % specie, eta }; };

// la carta numero `n` (0 = la prima) di oggi: tutto quello che serve a costruirla. Ogni 8 si passa da lei (null)
export const carta = (g, n, { calmo = false, ospiti = 31 } = {}) => {
    let quale = 0, i = n, ordine = giro(g, 0, { calmo });
    while (i > ordine.length) { i -= ordine.length + 1; ordine = giro(g, ++quale, { calmo, dopo: ordine[ordine.length - 1] }); }   // i giri non sono tutti lunghi uguali
    if (i === ordine.length) return null;
    const nome = ordine[i], postoRara = 1 + (seme(g, 5) % 3), raro = quale === 0 && raraDi(g) && nome !== TERZO && i === (postoRara === 2 ? 3 : postoRara);
    return { nome, giorno: g, giro: quale, variante: (variante(g, nome) + quale) % VARIANTI, rara: raro, ospite: ospiteDi(g, ospiti), tana: tanaDi(g) === nome, germoglio: germoglio(g), chiave: `momento:${nome}:${g}:${quale}` };
};

// dal punto `n` del giro alla carta dopo (`verso` 1) o prima (-1), tra quelle che `ha(nome)`: [punto, carta]. Carta null = tocca a lei
export const passa = (g, n, verso, ha, opz) => { for (let k = n + verso; k >= 0; k += verso) { const c = carta(g, k, opz); if (!c || ha(c.nome)) return [k, c]; } return [-1, null]; };
// da lei si riparte sempre con un gioco: il suo posto nel giro si salta
export const riparte = (g, n, ha, opz) => { const p = passa(g, n, 1, ha, opz); return p[1] ? p : passa(g, p[0], 1, ha, opz); };
// la riga sul telefono: l'ultima carta vista oggi, "giorno:punto". Di un altro giorno, o rovinata = si comincia da capo (-1)
export const scrivi = (g, n) => `${g}:${n}`;
export const leggi = (riga, g) => { const m = /^(\d+):(-?\d+)$/.exec(riga || ''); return m && +m[1] === g ? Math.max(-1, +m[2]) : -1; };
