// Nomi delle misure salvate in visita (dettagli): li usano la finestra delle misure e il terminale.
const LABELS = {
    altezza: 'Altezza', cm_collo: 'Collo', cm_torace: 'Torace', cm_vita_min: 'Vita', cm_fianchi_max: 'Fianchi',
    dm_omero: 'Omero', dm_femore: 'Femore', dm_polso: 'Polso', dm_biacrom: 'Biacromiale', dm_biiliaco: 'Biiliaco', dm_torace_trasv: 'Torace trasv.',
    pl_pettorale: 'Pettorale', pl_tricipite: 'Tricipite', pl_bicipite: 'Bicipite', pl_sottoscap: 'Sottoscapolare', pl_ascellare: 'Ascellare',
    pl_addome: 'Addome', pl_sovrailiaca: 'Sovrailiaca', pl_coscia: 'Coscia', pl_polpaccio: 'Polpaccio',
};
export const measureLabel = (k) => {
    if (LABELS[k]) return LABELS[k];
    const t = k.replace(/^(circ|len|pl)_/, '').replace(/_(sx|dx)$/, ' $1').replace(/_/g, ' ');
    return t.charAt(0).toUpperCase() + t.slice(1);
};
