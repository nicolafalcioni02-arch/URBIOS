// Contenuti clinici della scheda: definizioni, dati da rilevare, sintomi, esami e lettura automatica.
// Soglie: FIGO (ciclo), STRAW+10 (transizione), T-score OMS (MOC). Da confermare con il professionista.
export const GRADI = ['No', 'Lieve', 'Medio', 'Forte'];

const num = (name, label, hint, unit) => ({ name, label, hint, unit, type: 'number' });
const sel = (name, label, options, hint) => ({ name, label, options, hint });
const SI_NO = ['', 'No', 'Sì'];
const ULTIMA = { name: 'f_ultima_mestruazione', label: 'Ultima mestruazione', type: 'date', hint: 'Primo giorno' };
const CONTRA = sel('f_contraccettivo', 'Contraccezione', ['', 'Nessuna', 'Pillola estroprogestinica', 'Pillola solo progestinica', 'Spirale ormonale', 'Spirale in rame', 'Anello / cerotto', 'Impianto sottocutaneo', 'Metodi di barriera']);
const TOS = sel('f_tos', 'Terapia ormonale sostitutiva', SI_NO);
const CERCA = sel('f_gravidanza_attuale', 'Cerca una gravidanza', ['', 'No', 'Cerco una gravidanza']);

export const SCHEDE = {
    ciclo: {
        def: 'Mestruazioni presenti. Intervallo normale 24-38 giorni, flusso fino a 8 giorni.',
        campi: [ULTIMA, num('f_ciclo_durata', 'Intervallo tra i cicli', 'Normale 24-38', 'giorni'), num('f_flusso_giorni', 'Durata del flusso', 'Normale fino a 8', 'giorni'), sel('f_flusso', 'Quantità del flusso', ['', 'Scarso', 'Normale', 'Abbondante']), sel('f_spm', 'Sindrome premestruale', SI_NO), CONTRA, CERCA],
        sintomi: ['Dolore mestruale', 'Gonfiore', 'Stanchezza', 'Fame nervosa', 'Umore'],
        esami: ['Emocromo', 'Ferritina'],
    },
    perimenopausa: {
        def: 'Transizione: intervalli che variano di 7 giorni o più, oppure salti di 60 giorni o più.',
        campi: [ULTIMA, num('f_intervallo_max', 'Intervallo più lungo in un anno', 'Da 60: transizione avanzata', 'giorni'), CONTRA, TOS],
        sintomi: ['Vampate', 'Sonno disturbato', 'Umore', 'Aumento di peso'],
        esami: ['FSH', 'TSH', 'Profilo lipidico'],
    },
    menopausa: {
        def: 'Nessuna mestruazione da almeno 12 mesi, senza altre cause.',
        campi: [ULTIMA, num('f_menopausa_eta', 'Età alla menopausa', 'Prima dei 45: precoce', 'anni'), sel('f_menopausa_tipo', 'Tipo', ['', 'Naturale', 'Chirurgica', 'Indotta da terapie']), num('f_moc', 'Ultima MOC (T-score)', 'Fino a -2,5: osteoporosi'), TOS],
        sintomi: ['Vampate', 'Sonno disturbato', 'Secchezza', 'Dolori articolari', 'Aumento di peso'],
        esami: ['Vitamina D', 'Calcio', 'Profilo lipidico', 'Glicemia'],
    },
    amenorrea: {
        def: 'Assenza da 3 mesi (cicli prima regolari) o 6 mesi (irregolari). Prima escludere la gravidanza.',
        campi: [ULTIMA, num('f_ore_allenamento', 'Allenamento a settimana', 'Per valutare il deficit energetico', 'ore'), CONTRA, CERCA],
        sintomi: ['Stanchezza', 'Calo di peso', 'Infortuni', 'Freddolosità'],
        esami: ['beta-hCG', 'FSH', 'LH', 'Estradiolo', 'Prolattina', 'TSH'],
    },
    gravidanza: {
        def: 'Cambiano i fabbisogni nutrizionali.',
        campi: [num('f_settimana_gestazionale', 'Settimana gestazionale', 'Da 1 a 42', 'sett.'), num('f_peso_pregravidico', 'Peso pregravidico', "Per valutare l'aumento", 'kg')],
        sintomi: ['Nausea', 'Reflusso', 'Stipsi', 'Stanchezza'],
        esami: ['Glicemia', 'Emocromo', 'Ferritina'],
    },
    allattamento: {
        def: 'Cambiano i fabbisogni nutrizionali.',
        campi: [sel('f_allattamento', 'Tipo di allattamento', ['Sì', 'Sì, esclusivo', 'Sì, misto']), num('f_mesi_parto', 'Mesi dal parto', '', 'mesi'), CONTRA],
        sintomi: ['Stanchezza', 'Fame intensa'],
        esami: ['Emocromo', 'Ferritina'],
    },
};

const PRESET = new Set(Object.values(SCHEDE).flatMap((s) => s.sintomi));
export const sintomiExtra = (p) => Object.keys(p?.f_sint || {}).filter((n) => !PRESET.has(n));

// Grado 0-3 di un sintomo; undefined = non rilevato. Il dolore già scritto nel vecchio campo resta valido.
export const grado = (p, nome) => {
    const v = p?.f_sint?.[nome];
    if (v !== undefined) return v;
    if (nome === 'Dolore mestruale') return { No: 0, Lieve: 1, Moderata: 2, Severa: 3 }[p?.f_dismenorrea];
    return undefined;
};

const n = (v) => {
    const x = parseFloat(String(v ?? '').replace(',', '.'));
    return Number.isFinite(x) ? x : null;
};

// Frasi di lettura dei dati inseriti.
export const lettura = (p, s, today = new Date()) => {
    const out = [];
    if (s !== 'gravidanza' && p.f_ultima_mestruazione) {
        const g = Math.floor((today - new Date(p.f_ultima_mestruazione)) / 864e5);
        if (g >= 0) {
            out.push(`Giorni dall'ultima mestruazione: ${g}.`);
            if (s === 'ciclo' && g >= 90) out.push("Oltre 90 giorni: valutare se si tratta di amenorrea.");
            if (s === 'menopausa' && g < 365) out.push('Meno di 12 mesi: la menopausa non è ancora definibile.');
        }
    }
    if (s === 'ciclo') {
        const i = n(p.f_ciclo_durata);
        if (i !== null && (i < 24 || i > 38)) out.push('Intervallo tra i cicli fuori norma.');
        if (n(p.f_flusso_giorni) > 8) out.push('Flusso prolungato.');
        if (p.f_flusso === 'Abbondante') out.push('Flusso abbondante: controllare il ferro.');
    }
    if (s === 'perimenopausa' && n(p.f_intervallo_max) >= 60) out.push('Compatibile con transizione avanzata.');
    if (s === 'menopausa') {
        const eta = n(p.f_menopausa_eta);
        if (eta !== null && eta < 45) out.push('Menopausa precoce.');
        const t = n(p.f_moc);
        if (t !== null && t <= -2.5) out.push("T-score nell'intervallo dell'osteoporosi.");
        else if (t !== null && t < -1) out.push("T-score nell'intervallo dell'osteopenia.");
    }
    const last = [...(p.visite || [])].sort((a, b) => String(b.data).localeCompare(String(a.data)))[0];
    const h = n(last?.dettagli?.altezza);
    if (s === 'amenorrea' && h && n(last.peso)) {
        const bmi = n(last.peso) / (h / 100) ** 2;
        if (bmi < 18.5) out.push(`BMI ${bmi.toFixed(1)} all'ultima visita (sottopeso): valutare l'energia disponibile.`);
    }
    return out;
};
