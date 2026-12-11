import React, { useEffect, useRef, useState } from 'react';
import ReactDOM from 'react-dom';

// Tendina disegnata dall'app, al posto del <select> di sistema. L'elenco sta in un portale: non viene tagliato dalle schede.
const ROW = 38;

export const FieldSelect = ({ value, options, onChange, label }) => {
    const [pos, setPos] = useState(null); // null = chiusa
    const [active, setActive] = useState(0);
    const btn = useRef(null);
    const list = useRef(null);
    const open = !!pos;

    const show = () => {
        const r = btn.current.getBoundingClientRect();
        const height = Math.min(options.length * ROW + 12, 300);
        const up = r.bottom + height + 8 > window.innerHeight && r.top > height;
        setActive(Math.max(0, options.indexOf(value)));
        setPos({ left: r.left, width: r.width, maxHeight: 300, ...(up ? { bottom: window.innerHeight - r.top + 6 } : { top: r.bottom + 6 }) });
    };
    const pick = (o) => {
        setPos(null);
        onChange(o);
    };

    // si chiude toccando fuori, scorrendo la pagina o ridimensionando
    useEffect(() => {
        if (!open) return undefined;
        const out = (e) => {
            if (!btn.current?.contains(e.target) && !list.current?.contains(e.target)) setPos(null);
        };
        const events = [['pointerdown', out], ['scroll', out], ['resize', () => setPos(null)]];
        events.forEach(([n, f]) => window.addEventListener(n, f, true));
        return () => events.forEach(([n, f]) => window.removeEventListener(n, f, true));
    }, [open]);

    useEffect(() => {
        list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
    }, [active, open]);

    const onKeyDown = (e) => {
        if (!open) {
            if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
                e.preventDefault();
                show();
            }
            return;
        }
        if (e.key === 'Tab') return setPos(null);
        if (!['ArrowDown', 'ArrowUp', 'Enter', ' ', 'Escape'].includes(e.key)) return;
        e.preventDefault();
        e.stopPropagation();
        if (e.key === 'ArrowDown') setActive((i) => Math.min(options.length - 1, i + 1));
        else if (e.key === 'ArrowUp') setActive((i) => Math.max(0, i - 1));
        else if (e.key === 'Escape') setPos(null);
        else pick(options[active]);
    };

    return (
        <>
            <button
                ref={btn}
                type="button"
                className="fld flex items-center justify-between gap-2 text-left"
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-label={label ? `${label}: ${value || 'non indicato'}` : undefined}
                onClick={() => (open ? setPos(null) : show())}
                onKeyDown={onKeyDown}
            >
                <span className="truncate">{value || <span className="text-[color:var(--muted)]">Scegli</span>}</span>
                <i className={`ph ph-caret-${open ? 'up' : 'down'} text-[color:var(--muted)] flex-none`}></i>
            </button>
            {open &&
                ReactDOM.createPortal(
                    <ul ref={list} role="listbox" aria-label={label} className="fixed overflow-y-auto p-1.5 rounded-2xl bg-white border border-[color:var(--line)] shadow-xl" style={{ ...pos, zIndex: 40000 }}>
                        {options.map((o, i) => (
                            <li
                                key={o}
                                role="option"
                                aria-selected={o === value}
                                onPointerEnter={() => setActive(i)}
                                onClick={() => pick(o)}
                                className="flex items-center justify-between gap-2 px-3 rounded-xl cursor-pointer text-[14px] text-[color:var(--ink)]"
                                style={{ minHeight: ROW, background: i === active ? 'var(--soft)' : undefined }}
                            >
                                {o || <span className="text-[color:var(--muted)]">Non indicato</span>}
                                {o === value && <i className="ph-bold ph-check flex-none"></i>}
                            </li>
                        ))}
                    </ul>,
                    document.body
                )}
        </>
    );
};
