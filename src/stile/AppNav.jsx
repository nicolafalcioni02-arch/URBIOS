// Barra laterale dell'aspetto "Nuovo" per la home e le sezioni (Agenda, Contabilità, Ricerca, Chef)
import React, { createContext, useContext } from 'react';
import { createPortal } from 'react-dom';
import { UrbiosWordmark } from '../brand/UrbiosLogo';
import { useNavArrows } from './useNavArrows';

// posto sotto la voce aperta, dove la sezione mette il suo sottomenu
export const SubSlot = createContext(null);

export const SubMenu = ({ items, value, onPick }) => {
    const slot = useContext(SubSlot);
    if (!slot) return null;
    return createPortal(
        items.map(([id, label], i) => (
            <button key={id} type="button" className={`pn-sub ${value === id ? 'on' : ''} ${i === items.length - 1 ? 'last' : ''}`} onClick={() => onPick(id)}>{label}</button>
        )),
        slot,
    );
};

// entries e footer: [id, testo, azione, nota]
export const AppNav = ({ entries, footer, active, setSlot, children }) => {
    const nav = useNavArrows();
    const item = ([id, label, onClick, note, side]) => (
        <React.Fragment key={id}>
            <div className="nv-navrow">
                <button type="button" className={`pn-item ${active === id ? 'on' : ''}`} onClick={onClick} data-noarrow={['ai', 'student', 'pets'].includes(id) || undefined}>{label}{note ? <small>{note}</small> : null}</button>
                {side}
            </div>
            {active === id && <div ref={setSlot} className="nv-subs" />}
        </React.Fragment>
    );
    return (
        <nav className="pn nv-homenav" ref={nav}>
            <div className="pn-logo"><UrbiosWordmark /></div>
            {entries.map(item)}
            <div className="nv-homenav-end">
                {footer.map(item)}
                {children}
            </div>
        </nav>
    );
};
