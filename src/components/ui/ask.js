// Conferma interna a URBIOS, al posto di window.confirm: ask('Eliminare?').then((ok) => ...)
// Esc o un tocco fuori valgono "Annulla".
export const ask = (message, yes = 'Elimina') =>
    new Promise((resolve) => {
        const before = document.activeElement;
        const el = (tag, css, text) => {
            const n = document.createElement(tag);
            n.style.cssText = css;
            if (text) n.textContent = text;
            return n;
        };
        const back = el('div', 'position:fixed;inset:0;z-index:100000;display:grid;place-items:center;padding:20px;background:rgba(18,19,23,.35)');
        back.className = 'ask-veil';
        const box = el('div', 'width:min(380px,100%);background:#fff;color:var(--ink);border:1px solid var(--line);border-radius:20px;padding:20px;box-shadow:0 20px 60px rgba(18,19,23,.25)');
        box.setAttribute('role', 'alertdialog');
        box.setAttribute('aria-modal', 'true');
        box.setAttribute('aria-label', message);
        const row = el('div', 'display:flex;gap:8px;justify-content:flex-end;margin-top:18px');
        const button = 'height:38px;padding:0 18px;border-radius:999px;font-size:14px;font-weight:500;cursor:pointer;';
        const no = el('button', button + 'border:1px solid var(--line);background:#fff;color:var(--ink)', 'Annulla');
        const ok = el('button', button + 'border:0;color:#fff;background:' + (yes === 'Elimina' ? 'var(--bad)' : 'var(--ink)'), yes);
        const done = (value) => {
            document.removeEventListener('keydown', onKey, true);
            back.remove();
            before?.focus?.();
            resolve(value);
        };
        const onKey = (e) => {
            if (e.key === 'Escape') {
                e.stopPropagation();
                done(false);
            } else if (e.key === 'Tab') {
                e.preventDefault();
                (document.activeElement === no ? ok : no).focus();
            }
        };
        no.onclick = () => done(false);
        ok.onclick = () => done(true);
        // i click non devono arrivare alla pagina sotto (che chiuderebbe menu e pannelli)
        back.onmousedown = (e) => e.stopPropagation();
        back.onclick = (e) => {
            e.stopPropagation();
            if (e.target === back) done(false);
        };
        row.append(no, ok);
        box.append(el('p', 'font-size:15px;line-height:1.45;margin:0;white-space:pre-line', message), row);
        back.append(box);
        document.body.append(back);
        document.addEventListener('keydown', onKey, true);
        no.focus();
    });

// Importa un database da file JSON: controlla la forma e chiede conferma, perché sostituisce quello che c'è
export const importaDb = (event, attuale, applica, cosa) => {
    const input = event.target;
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    const conta = (x) => (Array.isArray(x) ? x.length : Object.keys(x).length);
    reader.onload = async (ev) => {
        let dati = null;
        try { dati = JSON.parse(ev.target.result); } catch { /* non è JSON */ }
        input.value = ''; // lo stesso file si può scegliere di nuovo
        if (!dati || typeof dati !== 'object' || Array.isArray(dati) !== Array.isArray(attuale) || !conta(dati)) {
            alert(`Il file non contiene ${cosa}: non ho cambiato nulla.`);
            return;
        }
        if (await ask(`Sostituire ${cosa} con quelli del file (${conta(dati)} voci)? Gli attuali (${conta(attuale)}) si perdono.`, 'Sostituisci')) applica(dati);
    };
    reader.readAsText(file);
};

// Conferma breve e senza pulsanti («Visita salvata»): compare in alto e se ne va da sola
export const avvisa = (testo) => {
    const n = document.createElement('div');
    n.className = 'ask-toast';
    n.setAttribute('role', 'status');
    n.textContent = testo;
    document.body.append(n);
    setTimeout(() => n.remove(), 2600);
};
