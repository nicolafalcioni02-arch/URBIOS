// Gli spettacolini di URBIOS in Home: quando è in pace, ogni tanto si trasforma in una figura e poi torna sé stessa.
// PURO: qui si decide solo quando e quali; le figure stanno in `mondo/figure/`, la regia in `Chiacchiera.jsx`.
export const FIGURE = ['tre', 'cuore', 'farfalla', 'tromba', 'fuochi', 'tazza', 'ciotola', 'mela', 'luna', 'atleta', 'aereo'];

// le figure giuste per adesso. `momento` = {ora 0..23, allenamento: oggi c'è da allenarsi, finito: tutto fatto, messaggi: qualcuno aspetta una risposta}
export const adatte = ({ ora = 12, allenamento, finito, messaggi } = {}) => [
    ora >= 5 && ora < 11 ? 'tazza' : ora >= 11 && ora < 15 ? 'ciotola' : ora >= 15 && ora < 18 ? 'mela' : 'luna',
    ...(allenamento ? ['atleta'] : []), ...(finito ? ['fuochi', 'cuore'] : []), ...(messaggi ? ['aereo'] : []),
];

// I giorni di festa: una figura che esce solo allora, e la frase che URBIOS dice mentre la fa
const pasqua = (a) => {   // Meeus, calendario gregoriano: [mese 1..12, giorno]
    const d = Math.floor, b = d(a / 100), c = a % 100, h = (19 * (a % 19) + b - d(b / 4) - d((b - d((b + 8) / 25) + 1) / 3) + 15) % 30;
    const l = (32 + 2 * (b % 4) + 2 * d(c / 4) - h - (c % 4)) % 7, x = h + l - 7 * d((a % 19 + 11 * h + 22 * l) / 451) + 114;
    return [d(x / 31), x % 31 + 1];
};
export const festa = (oggi = new Date()) => {
    const m = oggi.getMonth() + 1, g = oggi.getDate(), e = ([mese, giorno]) => m === mese && g === giorno;
    if (m === 12 && g >= 24 && g <= 26) return { figura: 'albero', frase: 'Ho acceso le luci. Buone feste!' };
    if (e(pasqua(oggi.getFullYear()))) return { figura: 'uovo', frase: 'Toc toc… buona Pasqua!' };
    if (e([12, 31]) || e([1, 1])) return { figura: 'capodanno', frase: 'Buon anno! Un altro giro insieme.' };
    if (m === 6 && g === (oggi.getFullYear() % 4 ? 21 : 20)) return { figura: 'sole', frase: 'Il giorno più lungo dell’anno!' };
    return null;
};

// una o due figure per questa volta: più spesso una adatta al momento, mai la stessa due volte di fila (`ultima` compresa).
// Nei giorni di festa (`momento.oggi`, se no adesso) esce la figura della festa, da sola
export const scaletta = (momento, ultima, caso = Math.random) => {
    const oggi = festa(momento?.oggi)?.figura;
    if (oggi && oggi !== ultima) return [oggi];
    const una = (prima) => {
        const giuste = adatte(momento).filter((f) => f !== prima), altre = FIGURE.filter((f) => f !== prima);
        const tra = giuste.length && caso() < .6 ? giuste : altre;
        return tra[Math.min(tra.length - 1, Math.floor(caso() * tra.length))];
    };
    const prima = una(ultima);
    return caso() < .4 ? [prima, una(prima)] : [prima];
};

// Cosa fa dopo, quando è in pace, e tra quanti ms: dice una cosa (8 s), poi uno spettacolino, e così via, mai insieme.
// Il primo spettacolino arriva dopo 20 s di quiete, poi ne passano 40-70 tra uno e l'altro. `dette`, `fatti` = quante volte finora;
// `subito` = la prima cosa la dice appena arrivata
export const DICE = 8000;
export const poi = ({ dette = 0, fatti = 0, cose = true, mostra = true, subito = false }, caso = Math.random) => {
    if (!mostra) return cose ? { fa: 'dice', tra: dette ? 30000 : subito ? 300 : 6000 } : null;
    if (!cose) return { fa: 'mostra', tra: fatti ? 40000 + caso() * 28000 : 20000 };
    if (dette > fatti) return { fa: 'mostra', tra: fatti ? 14000 + caso() * 14000 : 9000 };
    return { fa: 'dice', tra: dette ? 18000 + caso() * 14000 : subito ? 300 : 6000 };
};

// L'apertura dell'app cambia ogni volta: ora entra lo sciame (null), ora prima di lei c'è una figura breve. `volta` = quante aperture finora
const APERTURE = [null, 'cuore', 'tre', null, 'farfalla', 'aereo', null, 'tromba', 'fuochi', null, 'mela'];
export const apertura = (volta) => APERTURE[(Math.max(0, Math.floor(Number(volta) || 0))) % APERTURE.length];
