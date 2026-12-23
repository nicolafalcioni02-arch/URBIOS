// Hacker mode — le grandezze che si possono chiedere: come si nominano e dove si leggono in una visita (vedi corpi()).
import { num } from '../../rotta/logic/base';

const sue = (k) => (x) => x.sue[k];
const det = (k) => (x) => num(x.v.dettagli?.[k]) ?? (String(x.v.dettagli?.[k] || '').trim() || null);
const coppia = (x) => (x.sue.cm_vita_min && x.sue.cm_fianchi_max ? x.sue.cm_vita_min / x.sue.cm_fianchi_max : null);

// l'ordine conta: le più precise prima
const FISSE = [
    ['whr', /\b(rapporto vita( e)? fianchi|vita fianchi|whr)\b/, 'rapporto vita/fianchi', '', coppia, 2, () => 'vita ÷ fianchi'],
    ['pliche', /\bplic/, 'pliche', 'mm', null],
    ['bmi', /\b(bmi|imc|indice di massa)\b/, 'BMI', '', (x) => (x.peso && x.statura ? x.peso / (x.statura / 100) ** 2 : null), 1, () => 'peso ÷ altezza²'],
    ['grasso', /\bgrasso\b/, 'massa grassa', '%', (x) => x.mg?.fm, 1, (x) => (x.mg ? `secondo ${x.mg.nome}` : null)],
    ['magra', /\bmagra\b/, 'massa magra', 'kg', (x) => (x.peso && x.mg ? x.peso * (1 - x.mg.fm / 100) : null), 1, (x) => (x.mg ? `peso − massa grassa secondo ${x.mg.nome}` : null)],
    ['vita', /\bvita\b(?! (quotidiana|sedentaria))/, 'vita', 'cm', sue('cm_vita_min')],
    ['fianchi', /\bfianchi\b/, 'fianchi', 'cm', sue('cm_fianchi_max')],
    ['collo', /\bcollo\b/, 'collo', 'cm', sue('cm_collo')],
    ['torace', /\b(torace|petto)\b/, 'torace', 'cm', sue('cm_torace')],
    ['braccio', /\b(braccio|braccia|bicipiti?)\b/, 'braccio', 'cm', sue('circ_braccio')],
    ['coscia', /\b(coscia|cosce|gamba|gambe)\b/, 'coscia', 'cm', sue('circ_coscia')],
    ['polpaccio', /\bpolpacci?o?\b/, 'polpaccio', 'cm', sue('circ_polpaccio')],
    ['pressione', /\b(pressione|sistolica|diastolica)\b/, 'pressione', 'mmHg', (x) => (x.v.dettagli?.pa_max ? `${x.v.dettagli.pa_max}/${x.v.dettagli.pa_min || '—'}` : null)],
    ['fc', /\b(battiti|frequenza cardiaca|bpm)\b/, 'frequenza cardiaca', 'bpm', det('hr')],
    ['spo2', /\b(saturazione|spo2)\b/, 'saturazione', '%', det('spo2')],
    ['sonno', /\b(sonno|dorme|dormire)\b/, 'sonno', 'ore', det('ore_sonno')],
    ['stress', /\bstress\w*\b/, 'stress', '', det('stress')],
    ['alvo', /\b(alvo|intestino|stipsi)\b/, 'alvo', '', det('alvo')],
    ['diuresi', /\bdiuresi\b/, 'diuresi', '', det('diuresi')],
    ['hdl', /\bhdl\b/, 'colesterolo HDL', 'mg/dL', det('bl_hdl')],
    ['ldl', /\bldl\b/, 'colesterolo LDL', 'mg/dL', det('bl_ldl')],
    ['colesterolo', /\bcolesterolo\b/, 'colesterolo totale', 'mg/dL', det('bl_col_tot')],
    ['trigliceridi', /\btrigliceridi\b/, 'trigliceridi', 'mg/dL', det('bl_trig')],
    ['glicata', /\b(glicata|hba1c)\b/, 'emoglobina glicata', '%', det('bg_hba1c')],
    ['glicemia', /\bglicemia\b/, 'glicemia', 'mg/dL', det('bg_glicemia')],
    ['insulina', /\binsulina\b/, 'insulina', 'µU/mL', det('bg_insulina')],
    ['homa', /\bhoma\b/, 'HOMA-IR', '', det('bg_homair')],
    ['vitd', /\bvitamina d\b/, 'vitamina D', 'ng/mL', det('br_vitamina_d25oh')],
    ['ferritina', /\bferritina\b/, 'ferritina', 'ng/mL', det('br_ferritina')],
    ['ferro', /\b(ferro|sideremia)\b/, 'ferro', 'µg/dL', det('br_sideremia_ferro')],
    ['creatinina', /\bcreatinina\b/, 'creatinina', 'mg/dL', det('br_crea')],
    ['urico', /\b(acido urico|uricemia)\b/, 'acido urico', 'mg/dL', det('br_urico')],
    ['ast', /\b(ast|got)\b/, 'AST', 'U/L', det('br_ast')],
    ['alt', /\b(gpt|transaminas\w*)\b/, 'ALT', 'U/L', det('br_alt')],
    ['ggt', /\b(gamma ?gt|ggt)\b/, 'gamma GT', 'U/L', det('br_gamma_gt')],
    ['tsh', /\b(tsh|tiroide)\b/, 'TSH', 'mUI/L', det('bt_tsh')],
    ['altezza', /\b(altezza|statura|alto|alta)\b/, 'altezza', 'cm', (x) => x.statura],
    ['peso', /\b(peso|pesa|pesano|pesava|pesato|pesante|leggero|leggera|kg)\b/, 'peso', 'kg', (x) => x.peso],
].map(([id, re, nome, u, val, dec = 1, come]) => ({ id, re, nome, u, val, dec, come }));

// esami configurati dal professionista e non già in elenco
const extra = (range) => Object.entries(range || {}).filter(([k]) => !FISSE.some((m) => k.endsWith(`_${m.id}`))).map(([k, r]) => {
    const nome = String(r.label || k).toLowerCase();
    const parola = nome.replace(/[^a-z0-9 ]+/g, ' ').trim().split(' ')[0];
    return parola.length >= 3 && !['sangue', 'esame', 'test'].includes(parola) ? { id: k, re: new RegExp(`\\b${parola}\\b`), nome, u: r.unit || '', val: det(k), dec: 2 } : null;
}).filter(Boolean);

export const misuraDi = (t, range) => FISSE.find((m) => m.re.test(t)) || extra(range).find((m) => m.re.test(t)) || null;
export const MISURA = (id) => FISSE.find((m) => m.id === id);
