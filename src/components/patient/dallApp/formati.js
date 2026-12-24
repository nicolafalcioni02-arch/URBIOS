// Date e numeri delle schermate «Dall'app» e «Aggiornamenti».
const locale = (iso) => { const [a, m, g] = String(iso).split('-').map(Number); return new Date(a, (m || 1) - 1, g || 1); };
export const giornoLungo = (iso) => locale(iso).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
export const giornoCorto = (iso) => locale(iso).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
export const quando = (t) => new Date(t).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', ...(new Date(t).getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) });
export const quandoOra = (t) => `${quando(t)}, ${new Date(t).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`;
export const num = (n) => Number(n).toLocaleString('it-IT', { maximumFractionDigits: 1 });
export const conSegno = (n) => `${n > 0 ? '+' : ''}${num(n)}`;
// «60 kg × 10 · RPE 8»
export const serieInParole = (s) => [
    [s.kg !== undefined && `${num(s.kg)} kg`, s.reps !== undefined && `${s.kg !== undefined ? '× ' : ''}${s.reps}${s.kg === undefined ? ' rip.' : ''}`].filter(Boolean).join(' '),
    ...(s.drop || []).map((d) => `poi ${[d.kg !== undefined && `${num(d.kg)} kg`, d.reps !== undefined && `× ${d.reps}`].filter(Boolean).join(' ')}`),
    s.rpe !== undefined && `RPE ${num(s.rpe)}`,
].filter(Boolean).join(' · ') || 'fatta';
