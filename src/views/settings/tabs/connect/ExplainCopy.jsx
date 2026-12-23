import React, { useState } from 'react';
import { Group, Btn } from '../../ui/kit';
import { copyText } from '../../ui/clipboard';
import { diary } from '../../../../connect/help/diary';
import { buildExplainPrompt } from '../../../../connect/help/explain';

// Tasto che copia la spiegazione completa del collegamento, da incollare in un'AI per fare domande.
export const ExplainCopy = ({ connect }) => {
    const [state, setState] = useState('');
    const [show, setShow] = useState(false);
    const text = () => buildExplainPrompt({ relayUrl: connect.relayUrl, online: connect.mode === 'online' });
    const copy = async () => {
        let ok = false;
        try { ok = (await copyText(text())) !== false; } catch { ok = false; }
        if (ok) { diary.record('aiuto', 'spiegazione copiata'); setState('ok'); setTimeout(() => setState(''), 2500); }
        else { setState('err'); setShow(true); }
    };
    return (
        <Group title="Fattelo spiegare da un'AI" icon="info" hint="Un testo completo su come funziona, come si collega il paziente, quale servizio scegliere e a cosa fare attenzione. Incollalo nell'AI che preferisci e fai le tue domande: non contiene nomi, password né dati dei pazienti.">
            <div className="st-btns">
                <Btn icon="copy" onClick={copy}>{state === 'ok' ? 'Copiato' : 'Copia la spiegazione'}</Btn>
                <Btn variant="ghost" onClick={() => setShow((s) => !s)}>{show ? 'Nascondi il testo' : 'Mostra il testo'}</Btn>
            </div>
            {state === 'err' && <p className="st-hint mt-2">Non riesco a copiare in automatico: seleziona il testo qui sotto e copialo a mano.</p>}
            {show && <textarea className="fld mt-3" readOnly rows={10} value={text()} onFocus={(e) => e.target.select()} style={{ width: '100%', height: 'auto', fontSize: 12.5 }} />}
        </Group>
    );
};
