import React from 'react';

// La nuvoletta di «Oggi»: qualcuno ti sta chiedendo qualcosa. Un tasto per rispondere, uno per rimandare.
export const Richiamo = ({ chi, testo, si, onSi, no, onNo }) => (
    <div className="rc" role="status">
        <small>{chi}</small>
        <p>{testo}</p>
        <div>
            <button type="button" className="rc-si" onClick={onSi}>{si}</button>
            {no ? <button type="button" className="rc-no" onClick={onNo}>{no}</button> : null}
        </div>
    </div>
);
