// Integratori e farmaci: patient.terapie = [{ id, nome, tipo, dose, inizio, fine }] (date AAAA-MM-GG).
// Lo storico sta nelle date, quindi chi smette si "interrompe", non si cancella.
// patient.terapie_dal = giorno in cui si è cominciato a tenere l'elenco: solo da lì "non in elenco" vuol dire "non assume".
export const chiave = (nome) => String(nome || '').trim().replace(/\s+/g, ' ').toLowerCase();

export const attivaIl = (t, data) => !!t.inizio && t.inizio <= data && (!t.fine || t.fine >= data);

// Colonne per la Ricerca: cx_<nome> = 'Sì' | 'No' per ogni visita. Senza certezza la cella resta vuota.
export const colonneTerapie = (patients, rows) => {
    const nomi = [...new Set(patients.flatMap((p) => (p.terapie || []).map((t) => chiave(t.nome))).filter(Boolean))];
    const byId = new Map(patients.map((p) => [String(p.id), p]));
    return rows.map((r) => {
        const p = byId.get(String(r.paziente_id));
        if (!p || !r.data) return r;
        const out = { ...r };
        nomi.forEach((n) => {
            const sue = (p.terapie || []).filter((t) => chiave(t.nome) === n);
            if (sue.some((t) => attivaIl(t, r.data))) out[`cx_${n}`] = 'Sì';
            else if (p.terapie_dal && r.data >= p.terapie_dal && sue.every((t) => t.inizio)) out[`cx_${n}`] = 'No';
        });
        return out;
    });
};
