// Aspetti grafici dell'app. L'aspetto scelto vive nel db (db.aspetto), così segue il file archivio.
// Ogni aspetto diverso da "classico" ha il suo foglio di stile in questa cartella, attivo solo con
// <html data-look="id">: togliere l'attributo riporta l'app esattamente com'era.

export const LOOKS = [
    {
        id: 'classico',
        name: 'Classico',
        sub: 'Per i più seri, che amano l\'eleganza: carta calda, inchiostro e niente fronzoli',
        swatches: ['#F6F5F2', '#FFFFFF', '#121317', '#2F54EB'],
    },
    {
        id: 'vetro',
        name: 'Vetro',
        sub: 'Per i più creativi e vivaci, che amano il colore: vetro, sfumature e un pizzico di follia',
        swatches: ['#FFFFFF', '#E3EC4F', '#C9C3F2', '#E6E3FA'],
    },
    {
        id: 'nuovo',
        name: 'Il solito gestionale, ma fatto meglio',
        sub: 'Ti piacciono i soliti gestionali? Allora questo ti piacerà da matti',
        swatches: ['#EEF3F7', '#FFFFFF', '#111820', '#8ECDF2'],
    },
    {
        id: 'rotta', // schermata a sé: src/rotta/
        name: 'Rotta',
        sub: 'Prima, oggi, dopo: il percorso del paziente in tre tempi',
        swatches: ['#FFFFFF', '#EDF2F6', '#0B1B2B', '#C6F3E9'],
    },
    {
        id: 'terminale', // schermata a sé: src/terminale/
        name: 'Hacker mode',
        sub: 'Un terminale: scrivi il codice e lui esegue, con l\'assistente accanto',
        swatches: ['#000000', '#0B1F10', '#39FF6A', '#39FF6A'],
    },
    {
        id: 'retro',
        name: 'Retrò',
        sub: 'Finestre, pixel e tramonti a griglia: il computer di quando eri piccolo',
        swatches: ['#ECE9FF', '#FF77D4', '#2B2BD6', '#E2F83C'],
    },
];

export const DEFAULT_LOOK = 'vetro';

export const lookOf = (db) => (LOOKS.some((l) => l.id === db?.aspetto) ? db.aspetto : DEFAULT_LOOK);

export const applyLook = (id) => {
    const root = document.documentElement;
    const look = id || DEFAULT_LOOK;
    if (look === 'classico') delete root.dataset.look;
    else root.dataset.look = look;
};
