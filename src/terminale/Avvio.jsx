// Hacker mode — il prompt e la schermata di avvio di un terminale vero.
import React from 'react';

const cartella = (nome) => (nome ? `/${nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/\s+/g, '-')}` : '');

export const Ps1 = ({ chi }) => <span className="tm-ps1"><i>urbios:</i>~{cartella(chi)}$</span>;

const SCRITTA = `██╗   ██╗██████╗ ██████╗ ██╗ ██████╗ ███████╗
██║   ██║██╔══██╗██╔══██╗██║██╔═══██╗██╔════╝
██║   ██║██████╔╝██████╔╝██║██║   ██║███████╗
██║   ██║██╔══██╗██╔══██╗██║██║   ██║╚════██║
╚██████╔╝██║  ██║██████╔╝██║╚██████╔╝███████║
 ╚═════╝ ╚═╝  ╚═╝╚═════╝ ╚═╝ ╚═════╝ ╚══════╝`;

// le righe escono una alla volta, come in un avvio: dicono solo cose vere
export const Avvio = ({ pazienti, demo, lancia }) => {
    const esiti = ['archivio aperto', `pazienti in archivio: ${pazienti}`, demo ? 'demo: non si salva niente' : 'si salva nel tuo file archivio'];
    const passo = (i) => ({ style: { '--i': i } });
    const comando = (c) => <button data-scelta="" onClick={() => lancia(c)}>{c}</button>;
    return (
        <section className="tm-avvio">
            <h1 aria-label="URBIOS" {...passo(0)}><pre aria-hidden="true">{SCRITTA}</pre></h1>
            {esiti.map((t, i) => <p key={t} {...passo(i + 2)}><b>[ OK ]</b> {t}</p>)}
            <p className="tm-vai" {...passo(6)}>digita {comando('aiuto')} per i comandi, {comando('domande')} per le domande, o scrivi quello che ti serve.</p>
            <p className="tm-nota" {...passo(7)}>↑ ↓ scelgono · Tab completa · {comando('tasti')} le scorciatoie · {comando('colori')} fosforo e carattere</p>
            <p className="tm-nota" {...passo(8)}>Archivia, cerca e calcola: non valuta i dati e non dà indicazioni.</p>
        </section>
    );
};
