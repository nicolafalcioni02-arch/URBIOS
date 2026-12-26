// Il Laboratorio sta in un archivio privato a parte (src/lab, fuori da questo git). Se manca, URBIOS si costruisce e funziona senza.
const lab = Object.values(import.meta.glob('./lab/collega.js', { eager: true }))[0] || {};

export const { notebookPages, NotebookPage, LAB_DEFAULT_OPTS, LAB_KINDS, buildLabHtml, labItems, wordMime, LabRunning, LabStock } = lab;
