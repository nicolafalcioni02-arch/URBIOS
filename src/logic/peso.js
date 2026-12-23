// Che direzione del peso è un buon segno per QUESTO paziente: -1 scendere, +1 salire, 0 non si sa (nessun colore).
// Puro (niente React). Test: src/logic/test/peso.test.js
const num = (v) => {
    const x = parseFloat(String(v ?? '').replace(',', '.'));
    return Number.isFinite(x) ? x : 0;
};

const SCENDERE = /dimagr|\bscendere\b|\bperd\w*\s+(\d|peso|chili|kg|grasso)|\b(perdita|calo)\s+(di\s+)?(peso|grasso)|\bridu\w+[^.;]{0,25}\b(peso|grass\w*|circonferenz\w*)/;
const SALIRE = /ingrass|\b(aument|prend|mett|recuper|acquist|riprend)\w*[^.,;]{0,20}\b(peso|massa(?!\s+grassa)|chili|kg)\b/;

export const versoPeso = (patient) => {
    const visite = [...(patient?.visite || [])].sort((a, b) => new Date(b.data) - new Date(a.data));
    const misurate = visite.filter((v) => !String(v.note || '').includes('Solo Dieta'));
    const peso = num(misurate.find((v) => num(v.peso))?.peso);
    const altezza = num(misurate.find((v) => num(v.dettagli?.altezza))?.dettagli.altezza) / 100;
    // sottopeso: un calo non è mai un buon segno, qualunque cosa dica il resto
    if (peso && altezza && peso / altezza ** 2 < 18.5) return 1;
    // l'ultima dieta impostata: deficit o surplus scelti dal professionista
    const dieta = num(visite.find((v) => v.dettagli?.diet_calc_data?.kcalAdjustPct !== undefined)?.dettagli.diet_calc_data.kcalAdjustPct);
    if (dieta) return Math.sign(dieta);
    // l'obiettivo scritto in anagrafica; se chiede entrambe le cose (ricomposizione) il peso non dice niente
    const testo = String(patient?.obiettivo || '').toLowerCase();
    return (SALIRE.test(testo) ? 1 : 0) - (SCENDERE.test(testo) ? 1 : 0);
};

export const tonoPeso = (delta, verso) => (!verso || !Number(delta) ? undefined : Math.sign(Number(delta)) === verso ? 'var(--ok)' : 'var(--bad)');
