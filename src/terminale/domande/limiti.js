// Hacker mode — ciò a cui URBIOS non risponde: valutazioni, diagnosi, indicazioni. Vince su ogni altra regola.
// Vedi docs/regolamentazione-dispositivo-medico.md: il programma archivia, cerca e calcola; non interpreta.
export const NON_VALUTA = 'URBIOS non valuta i dati, non fa diagnosi e non dà indicazioni: la valutazione è tua.';

// giudizi su un valore: non valgono se si chiede cosa c’è scritto in cartella
const GIUDIZI = [
    /\b(sovrappeso|sottopeso|obes\w*|normopeso|normal[ei]|norma|preoccupa\w*|anomal\w*|alterat\w*|sballat\w*|ottimale|ideale|peso forma|in salute|in forma|san[oa])\b/,
    /\b(va|vanno|sta|stanno) (bene|male)\b|\bfa (male|bene)\b|\btropp[oaie]\b|\brischi\w*|\bpericol\w*|\bgrave\b|\burgen\w*/,
    /\b(colesterolo|glicemia|pressione|trigliceridi|insulina|ferritina|bmi|grasso|hdl|ldl|glicata|creatinina|tsh|peso|valor\w+|esami)\b.*(?<!piu )\b(alt|bass|buon|cattiv)[oaie]\b/,
    /\b(e|sono) (alt|bass)[oaie] (il|la|i|le)\b/,
];
// diagnosi e indicazioni
const CLINICHE = [
    /\bdiagnos\w*|\b(secondo te|che ne pensi|cosa ne pensi|che ne dici|valut\w*|giudic\w*|interpret\w*|sintom\w*)\b/,
    /\b(potrebbe|puo) (avere|essere|soffrire)\b|\b(e|sara) malat\w*|\bche non va\b/,
    /\b(consigli\w*|sugger\w*|raccomandi|raccomandat\w*|prescri\w*|dovrebbe|dovrei)\b/,
    /\b(gli|le) (do|serve|servono|faccio fare|consiglio|prescrivo)\b|\b(cosa|che) (gli|le) (do|faccio)\b|\b(che|quale|quali) (dieta|scheda|farmaci|terapia|integratori|esercizi)\b.*\b(per|devo|dovrei)\b/,
    /\bcome (si )?(cur\w+|tratt\w+|abbass\w+|alz\w+|guar\w+|risolv\w+)\b|\b(far(gli|le)?|faccio a) (far )?(dimagr\w+|ingrass\w+|perdere|scendere|abbassare|aumentare)\b/,
    /\bpuo (mangiare|prendere|bere|assumere|fare (sport|palestra))\b|\b(fabbisogno|ha bisogno di|gli servono|le servono)\b/,
];

export const nonRisponde = (t) => {
    if (/^(ok )?va bene( grazie)?$/.test(t)) return false;
    return CLINICHE.some((re) => re.test(t)) || (!/\b(cartella|scritt[oaie])\b/.test(t) && GIUDIZI.some((re) => re.test(t)));
};
