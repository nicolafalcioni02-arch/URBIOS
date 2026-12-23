// Hacker mode — icone a tratto, tutte con lo stesso spessore.
import React from 'react';

const TRATTI = {
    chiudi: 'M4.5 4.5l7 7M11.5 4.5l-7 7',
    impostazioni: 'M2 4.5h7M12.5 4.5H14M2 11.5h1.5M7 11.5h7M9 4.5a1.75 1.75 0 1 0 3.5 0a1.75 1.75 0 1 0-3.5 0M3.5 11.5a1.75 1.75 0 1 0 3.5 0a1.75 1.75 0 1 0-3.5 0',
    aree: 'M2.5 2.5h4.25v4.25H2.5zM9.25 2.5h4.25v4.25H9.25zM2.5 9.25h4.25v4.25H2.5zM9.25 9.25h4.25v4.25H9.25z',
    esci: 'M6.5 2.5H3v11h3.5M10 5l3 3-3 3M13 8H6',
    colori: 'M8 2a6 6 0 1 0 0 12c1 0 1.4-.7 1.1-1.5-.4-1 .2-1.9 1.3-1.9H12a2 2 0 0 0 2-2C14 4.700 11.300 2 8 2zM5 8v.01M6.500 5v.01M10 5v.01',
};

export const Icona = ({ nome }) => (
    <svg className="tm-icona" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={TRATTI[nome]} />
    </svg>
);
