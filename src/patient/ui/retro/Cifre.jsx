import React from 'react';

// Cifre a quadretti (5×7) per i cronometri: lo stesso disegno a pixel dei titoli, ma col «2» che non si confonde con l'8
// (per questo non si usano le cifre di Pixelify Sans). Colore = testo corrente; altezza = 1em.
const DIGITS = [
    '01110 10001 10001 10001 10001 10001 01110', '00100 01100 00100 00100 00100 00100 01110',
    '01110 10001 00001 00010 00100 01000 11111', '11110 00001 00001 01110 00001 00001 11110',
    '00010 00110 01010 10010 11111 00010 00010', '11111 10000 11110 00001 00001 10001 01110',
    '00110 01000 10000 11110 10001 10001 01110', '11111 00001 00010 00100 01000 01000 01000',
    '01110 10001 10001 01110 10001 10001 01110', '01110 10001 10001 01111 00001 00010 01100',
].map((d) => d.split(' '));
const COLON = ['0', '0', '1', '0', '1', '0', '0'];

export const Cifre = ({ text }) => {
    let x = 0, d = '';
    for (const c of String(text)) {
        const rows = c === ':' ? COLON : DIGITS[+c];
        if (!rows) continue;
        rows.forEach((row, y) => [...row].forEach((on, i) => { if (on === '1') d += `M${x + i} ${y}h1.5v1h-1.5z`; }));
        x += rows[0].length + 1.5;
    }
    // +0.5: il tratto dell'ultima cifra è largo un quadretto e mezzo
    return <svg className="rt-cifre" viewBox={`0 0 ${x - 1} 7`} shapeRendering="crispEdges" role="img" aria-label={text}><path d={d} /></svg>;
};
