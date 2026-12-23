// Somatotipo di Heath-Carter dai dati della visita (pliche, diametri, circonferenze, altezza e peso).
// Un componente a cui manca anche un solo dato vale null: niente zeri al posto di ciò che non è stato misurato.
export const computeSomatotype = (visitData) => {
    const getVal = (k) => parseFloat(String(visitData[k] || '0').replace(',', '.')) || 0;
    // Omero e femore in cm. Il campo per un periodo diceva "mm": nessuno dei due arriva a 20 cm, quindi da 20 in su sono millimetri.
    const diametro = (k) => (getVal(k) >= 20 ? getVal(k) / 10 : getVal(k));

    const peso = getVal('peso');
    const altezza = getVal('altezza');
    const tricipite = getVal('pl_tricipite');
    const sottoscap = getVal('pl_sottoscap');
    const sovrailiaca = getVal('pl_sovrailiaca');
    const polpaccioPl = getVal('pl_polpaccio');
    const omero = diametro('dm_omero');
    const femore = diametro('dm_femore');
    const braccio = getVal('circ_braccio_flesso') || getVal('circ_braccio') || getVal('circ_braccio_dx') || getVal('circ_braccio_sx');
    const polpaccio = getVal('circ_polpaccio') || getVal('circ_polpaccio_dx') || getVal('circ_polpaccio_sx');

    const senza = (dati) => dati.filter(([, v]) => !v).map(([nome]) => nome);
    const mancano = {
        endo: senza([['altezza', altezza], ['plica tricipitale', tricipite], ['plica sottoscapolare', sottoscap], ['plica sovrailiaca', sovrailiaca]]),
        meso: senza([['altezza', altezza], ['diametro omero', omero], ['diametro femore', femore], ['circonferenza braccio', braccio], ['circonferenza polpaccio', polpaccio], ['plica tricipitale', tricipite], ['plica polpaccio', polpaccioPl]]),
        ecto: senza([['peso', peso], ['altezza', altezza]]),
    };

    let endo = null,
        meso = null,
        ecto = null;

    if (!mancano.endo.length) {
        const X = (tricipite + sottoscap + sovrailiaca) * (170.18 / altezza);
        endo = -0.7182 + 0.1451 * X - 0.00068 * Math.pow(X, 2) + 0.0000014 * Math.pow(X, 3);
    }
    if (!mancano.meso.length) {
        const braccioCorr = braccio - tricipite / 10;
        const polpaccioCorr = polpaccio - polpaccioPl / 10;
        meso = 0.858 * omero + 0.601 * femore + 0.188 * braccioCorr + 0.161 * polpaccioCorr - 0.131 * altezza + 4.5;
    }
    if (!mancano.ecto.length) {
        const hwr = altezza / Math.pow(peso, 0.3333);
        if (hwr >= 40.75) ecto = 0.732 * hwr - 28.58;
        else if (hwr > 38.25) ecto = 0.463 * hwr - 17.63;
        else ecto = 0.1;
    }

    const minimo = (v) => (v === null ? null : Math.max(0.1, v));
    return { endo: minimo(endo), meso: minimo(meso), ecto: minimo(ecto), mancano };
};

export const somatotipoCompleto = (s) => !!s && ['endo', 'meso', 'ecto'].every((k) => s[k] !== null && s[k] !== undefined);
