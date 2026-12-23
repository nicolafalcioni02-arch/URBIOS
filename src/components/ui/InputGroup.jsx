import React, { useState, useEffect } from 'react';
import { FieldSelect } from './FieldSelect';
import { valoreDubbio } from '../../logic/limiti';

export const InputGroup = ({ label, value: valueProp, placeholder, type = 'text', full = false, options = null, unit = null, grow = false, inputClass = '', maxLength, onChange, name, avviso = null, prima = null }) => {
    const [local, setLocal] = useState(valueProp ?? '');
    const taRef = React.useRef(null);
    // il campo "grow" è una riga che si allunga a capo invece di tagliare il testo
    const fit = () => {
        const el = taRef.current;
        if (el) {
            el.style.height = 'auto';
            el.style.height = `${el.scrollHeight}px`;
        }
    };
    useEffect(fit, [local, grow]);

    useEffect(() => {
        setLocal(valueProp ?? '');
    }, [valueProp]);

    const numerico = type === 'number' || !!unit || placeholder === 'Ohm';
    const dubbio = valoreDubbio(name, valueProp);
    const commit = (val) => {
        // il tastierino italiano scrive 84,6: i conti leggono il punto
        const v = numerico && typeof val === 'string' ? val.replace(',', '.') : val;
        if (v !== valueProp) {
            onChange && onChange(name, v);
        }
    };

    return (
        <div className={`space-y-1.5 ${full ? 'col-span-full' : ''}`}>
            <label className="fld-label">{label}{prima && <span className="fld-prima">prima {prima}</span>}</label>
            <div className="relative flex items-center">
                {options ? (
                    <FieldSelect
                        label={label}
                        value={local}
                        options={options}
                        onChange={(v) => {
                            setLocal(v);
                            commit(v);
                        }}
                    />
                ) : grow ? (
                    <textarea
                        ref={taRef}
                        rows={1}
                        value={local}
                        onChange={(e) => setLocal(e.target.value.replace(/\n/g, ' '))}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                commit(local);
                                e.target.blur();
                            }
                        }}
                        onBlur={() => commit(local)}
                        placeholder={placeholder || ' '}
                        className="fld resize-none overflow-hidden"
                        style={{ lineHeight: 1.35 }}
                    ></textarea>
                ) : (
                    <input
                        type={type}
                        value={local}
                        onChange={(e) => setLocal(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                commit(local);
                                e.target.blur();
                            }
                        }}
                        onBlur={() => commit(local)}
                        placeholder={placeholder || ' '}
                        maxLength={maxLength}
                        className={`fld ${inputClass}`}
                        style={unit ? { paddingRight: 40 } : undefined}
                        inputMode={numerico ? 'decimal' : undefined}
                        aria-invalid={dubbio ? true : undefined}
                    />
                )}
                {unit && <span className="absolute right-3 text-xs text-gray-400 font-medium pointer-events-none">{unit}</span>}
            </div>
            {(avviso || dubbio) && <p className="fld-warn" role="status">{avviso || dubbio}</p>}
        </div>
    );
};

// Aggiungiamo qui anche il componente TextAreaGroup per comodità
export const TextAreaGroup = ({ label, value: valueProp, placeholder, rows = 3, name, onChange }) => {
    const [local, setLocal] = useState(valueProp ?? '');
    useEffect(() => {
        setLocal(valueProp ?? '');
    }, [valueProp]);
    const commit = () => {
        onChange && onChange(name, local);
    };

    return (
        <div className="space-y-1.5 col-span-full">
            {label ? <label className="fld-label">{label}</label> : null}
            <textarea
                value={local}
                name={name}
                onChange={(e) => setLocal(e.target.value)}
                onBlur={() => commit()}
                rows={rows}
                placeholder={placeholder}
                className="fld resize-none"
                style={{ lineHeight: 1.5 }}
            ></textarea>
        </div>
    );
};

// Riga sinistra / destra: il nome a sinistra e due caselle uguali (le intestazioni Sx / Dx stanno sopra, nella scheda)
export const BilateralInput = ({ label, name, values = {}, onChange, prima = [] }) => {
    const sx = valoreDubbio(`${name}_sx`, values[`${name}_sx`]);
    const dx = valoreDubbio(`${name}_dx`, values[`${name}_dx`]);
    return (
    <div className="bil-row">
        <span className="bil-label" title={label}>
            {label}
            {prima.some(Boolean) && <span className="fld-prima">prima {[...new Set(prima.filter(Boolean))].join(' e ')}</span>}
        </span>
        <input aria-invalid={sx ? true : undefined} key={`sx-${values[`${name}_sx`] ?? ''}`} defaultValue={values[`${name}_sx`] ?? ''} type="text" inputMode="decimal" placeholder="–" aria-label={`${label} sinistro`} onBlur={(e) => onChange && onChange(`${name}_sx`, e.target.value.replace(',', '.'))} className="fld bil-fld" />
        <input aria-invalid={dx ? true : undefined} key={`dx-${values[`${name}_dx`] ?? ''}`} defaultValue={values[`${name}_dx`] ?? ''} type="text" inputMode="decimal" placeholder="–" aria-label={`${label} destro`} onBlur={(e) => onChange && onChange(`${name}_dx`, e.target.value.replace(',', '.'))} className="fld bil-fld" />
        {(sx || dx) && <p className="fld-warn" role="status" style={{ gridColumn: '1 / -1' }}>{sx || dx}</p>}
    </div>
    );
};
