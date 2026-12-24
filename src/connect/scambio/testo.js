// Il messaggio da copiare: «SEGNO…#». La «#» chiude il codice, così il testo scritto dopo non lo rovina.
export const inCodice = (segno, bytes) => { let t = ''; for (const x of bytes) t += String.fromCharCode(x); return segno + btoa(t) + '#'; };

// Tutti i codici di quel tipo dentro un testo qualsiasi (più messaggi incollati insieme, orari, saluti).
export const codici = (segno, testo) => {
    const out = [];
    for (const pezzo of String(testo || '').split(segno).slice(1)) {
        const m = /^[A-Za-z0-9+/\s]+={0,2}/.exec(pezzo);
        if (!m) continue;
        // senza «#» (messaggio tagliato) ci si prova lo stesso: la cifratura rifiuta i codici incompleti
        try { out.push(Uint8Array.from(atob(m[0].replace(/\s+/g, '')), (c) => c.charCodeAt(0))); } catch { /* non è un codice */ }
    }
    return out;
};
