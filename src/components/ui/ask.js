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
        box.append(el('p', 'font-size:15px;line-height:1.45;margin:0', message), row);
        back.append(box);
        document.body.append(back);
        document.addEventListener('keydown', onKey, true);
        no.focus();
    });
