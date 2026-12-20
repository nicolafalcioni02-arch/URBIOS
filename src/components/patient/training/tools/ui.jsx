import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom';
import { GLOSSARY } from './glossary';

export const isNuovo = () => document.documentElement.dataset.look === 'nuovo';

// La "i": al clic spiega la voce. Il riquadro sta sopra tutto, così non viene tagliato dalle finestre che scorrono.
export const Info = ({ text, label = 'Spiegazione' }) => {
    const [at, setAt] = useState(null);
    useEffect(() => {
        if (!at) return undefined;
        const close = () => setAt(null);
        const key = (e) => e.key === 'Escape' && close();
        window.addEventListener('click', close);
        window.addEventListener('keydown', key);
        window.addEventListener('scroll', close, true);
        return () => {
            window.removeEventListener('click', close);
            window.removeEventListener('keydown', key);
            window.removeEventListener('scroll', close, true);
        };
    }, [at]);
    const open = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const r = e.currentTarget.getBoundingClientRect();
        const below = r.bottom < window.innerHeight * 0.65;
        setAt(at ? null : { left: Math.max(8, Math.min(r.left, window.innerWidth - 300)), ...(below ? { top: r.bottom + 6 } : { bottom: window.innerHeight - r.top + 6 }) });
    };
    return (
        <>
            <button type="button" className="nv-i" onClick={open} aria-label={label} aria-expanded={!!at}>i</button>
            {at && ReactDOM.createPortal(<div className="nv-tip" role="tooltip" style={at} onClick={(e) => e.stopPropagation()}>{text}</div>, document.body)}
        </>
    );
};

const glossed = (label) => (isNuovo() && GLOSSARY[label] ? <Info text={GLOSSARY[label]} label={`Cos'è: ${label}`} /> : null);

// Nell'aspetto Nuovo la spiegazione sta dietro la "i"; con "fold" la sezione si apre solo al clic
const NuovoCard = ({ title, hint, fold, children }) => {
    const [open, setOpen] = useState(!fold);
    return (
        <section className="nv-card">
            {(title || hint) && (
                <header>
                    {fold ? (
                        <button type="button" className="nv-fold" onClick={() => setOpen(!open)} aria-expanded={open}>
                            <i className={`ph ${open ? 'ph-caret-down' : 'ph-caret-right'}`}></i> {title}
                        </button>
                    ) : (
                        <h3>{title}</h3>
                    )}
                    {hint && <Info text={hint} label={`Spiegazione: ${title}`} />}
                </header>
            )}
            {open && children}
        </section>
    );
};

export const Card = ({ title, hint, fold, children }) => (isNuovo() ? <NuovoCard title={title} hint={hint} fold={fold}>{children}</NuovoCard> : (
    <div style={{ background: '#FBFAF8', border: '1px solid #EEE', borderRadius: 16, padding: 16, marginBottom: 14 }}>
        {title && (
            <div style={{ fontSize: 12, fontWeight: 600, textTransform: '', color: '#121317', marginBottom: hint ? 2 : 10 }}>
                {title}
            </div>
        )}
        {hint && <div style={{ fontSize: 12, color: '#6E6D69', marginBottom: 10, lineHeight: 1.45 }}>{hint}</div>}
        {children}
    </div>
));

export const Field = ({ label, value, onChange, unit, placeholder, width = 120, type = 'text', list }) => (
    <span className="nv-field">{glossed(label)}<label style={{ display: 'inline-block', marginRight: 10, marginBottom: 8 }}>
        <span style={{ display: 'block', fontSize: 10, fontWeight: 700, color: '#6E6D69', textTransform: '', marginBottom: 3 }}>{label}</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <input
                type={type}
                list={list}
                value={value ?? ''}
                placeholder={placeholder}
                onChange={(e) => onChange(e.target.value)}
                style={{ width, padding: '9px 10px', borderRadius: 10, border: '1px solid #E0E0E5', fontSize: 14, background: '#fff', outline: 'none' }}
            />
            {unit && <span style={{ fontSize: 12, color: '#6E6D69' }}>{unit}</span>}
        </span>
    </label></span>
);

export const Pick = ({ label, value, onChange, options, width = 220 }) => (
    <span className="nv-field">{glossed(label)}<label style={{ display: 'inline-block', marginRight: 10, marginBottom: 8 }}>
        <span style={{ display: 'block', fontSize: 10, fontWeight: 700, color: '#6E6D69', textTransform: '', marginBottom: 3 }}>{label}</span>
        <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            style={{ width, padding: '9px 8px', borderRadius: 10, border: '1px solid #E0E0E5', fontSize: 13, background: '#fff' }}
        >
            {options.map((o) => (
                <option key={o.value} value={o.value}>
                    {o.label}
                </option>
            ))}
        </select>
    </label></span>
);

export const Result = ({ children, tone = 'blue' }) => (
    <div
        className="nv-result"
        style={{
            background: tone === 'blue' ? '#EAF3FF' : tone === 'green' ? '#EAF8EE' : '#FFFBD1',
            color: '#121317',
            borderRadius: 12,
            padding: '10px 14px',
            fontSize: 14,
            marginTop: 4,
            lineHeight: 1.5,
        }}
    >
        {children}
    </div>
);

export const Btn = ({ children, onClick, disabled, dark = true }) => (
    <button
        className={`nv-btn ${dark ? 'dark' : ''}`}
        disabled={disabled}
        onClick={onClick}
        style={{
            background: dark ? '#121317' : '#fff',
            color: dark ? '#fff' : '#121317',
            border: dark ? 'none' : '1px solid #DDD',
            borderRadius: 10,
            padding: '9px 14px',
            fontSize: 13,
            fontWeight: 700,
            cursor: disabled ? 'not-allowed' : 'pointer',
            opacity: disabled ? 0.5 : 1,
            marginRight: 8,
        }}
    >
        {children}
    </button>
);

export const Table = ({ head, rows, small, keep }) => {
    const [all, setAll] = useState(false);
    if (keep && !all && isNuovo()) {
        const idx = head.map((h, i) => (keep.includes(h) ? i : -1)).filter((i) => i >= 0);
        return (
            <>
                <Table small={small} head={idx.map((i) => head[i])} rows={rows.map((r) => idx.map((i) => r[i]))} />
                <button type="button" className="nv-more" onClick={() => setAll(true)}>Tutti i dati</button>
            </>
        );
    }
    return (
        <>
    <div style={{ overflowX: 'auto' }}>
        <table className="nv-table" style={{ borderCollapse: 'collapse', fontSize: small ? 12 : 13, width: '100%' }}>
            <thead>
                <tr>
                    {head.map((h, i) => (
                        <th
                            key={i}
                            style={{
                                textAlign: 'left',
                                padding: '6px 8px',
                                borderBottom: '2px solid #DDD',
                                fontSize: 11,
                                textTransform: '',
                                color: '#6E6D69',
                            }}
                        >
                            {h}
                            {glossed(h)}
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {rows.map((r, i) => (
                    <tr key={i}>
                        {r.map((c, j) => (
                            <td key={j} style={{ padding: '6px 8px', borderBottom: '1px solid #EEE' }}>
                                {c}
                            </td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    </div>
        {keep && isNuovo() && <button type="button" className="nv-more" onClick={() => setAll(false)}>Solo l’essenziale</button>}
        </>
    );
};

export const n1 = (x, d = 1) => (Number.isFinite(x) ? String(Math.round(x * 10 ** d) / 10 ** d).replace('.', ',') : '-');
export const toNum = (v) => {
    const n = parseFloat(String(v ?? '').replace(',', '.'));
    return Number.isFinite(n) ? n : NaN;
};
