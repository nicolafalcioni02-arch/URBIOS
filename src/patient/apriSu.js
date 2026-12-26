// Per il sito: apre la prova già su una schermata, toccando in fila i tasti con quei nomi («Pasti|Spesa»; «=testo» scrive nel campo), poi avvisa la pagina.
export const apriSu = async (passi) => {
    const pausa = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
    for (const t of (passi || '').split('|').filter(Boolean)) {
        if (t[0] === '=') {
            const campo = [...document.querySelectorAll('input')].filter((e) => e.getClientRects().length).pop();
            if (campo) { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(campo, t.slice(1)); campo.dispatchEvent(new Event('input', { bubbles: true })); }
            await pausa(500); continue;
        }
        for (let k = 0; k < 100; k++) {
            const tasti = [...document.querySelectorAll('button')].filter((e) => e.getClientRects().length), testo = (e) => e.textContent.trim();
            const e = tasti.find((x) => testo(x) === t || (x.getAttribute('aria-label') || '').trim() === t) || tasti.find((x) => testo(x).startsWith(t));
            if (e) { e.click(); break; }
            await pausa(80);
        }
        await pausa(500);
    }
    await pausa(700); window.parent.postMessage('urbios-pronta', '*');
};
