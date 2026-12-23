// Il percorso intero: cosa fa → avviso → (le scelte di chi lo usa) → chiedi → incolla → controlla → fatto.
// rispondi = false: la risposta si legge nell'AI e non torna in URBIOS.
import React, { useState } from 'react';
import { AiScreen, Avviso, Chiedi, Fatto, Incolla, Presentazione, Riserva, chiudi, indietro, usePasso } from './AiScreen';

export const AiFlow = ({ nome, intro, avvisato, setup = [], testo, sotto, opzioni, rispondi = true, onRead, errore, onForget, review, apply, fatto, onClose }) => {
    const ordine = ['intro', ...(avvisato ? [] : ['avviso']), ...setup.map((s) => s.id), 'chiedi', ...(rispondi ? ['incolla', 'controlla'] : []), 'fatto'];
    const [passo, go, verso] = usePasso(ordine);
    const [pasted, setPasted] = useState('');
    const [copiata, setCopiata] = useState(false);
    const [app, setApp] = useState(null); // l'AI aperta come app, per il link di riserva
    const i = ordine.indexOf(passo);
    const next = () => go(ordine[i + 1]);
    const scelta = setup.find((s) => s.id === passo);
    const write = (t) => { setPasted(t); onForget?.(); };
    const read = () => { if (onRead(pasted)?.ok) go('controlla'); };
    const asked = (ai, dove) => {
        setCopiata(true);
        setApp(dove === 'app' ? ai : null);
        go(rispondi ? 'incolla' : 'fatto');
    };

    let left = indietro(() => { if (passo === 'controlla') onForget?.(); go(ordine[i - 1]); });
    if (passo === 'intro') left = chiudi(onClose);
    if (passo === 'fatto') left = null;

    let main = null;
    if (passo === 'intro') main = ['Iniziamo', next];
    else if (passo === 'avviso') main = ['Ho capito, continua', next];
    else if (scelta) main = [scelta.main || 'Avanti', next, scelta.blocked];
    else if (passo === 'chiedi' && rispondi) main = ['Ho già la risposta', () => go('incolla'), false, 'chiaro'];
    else if (passo === 'incolla') main = ['Controlla', read, !pasted.trim()];
    else if (passo === 'controlla') main = [apply.label, () => { apply.fn(); if (fatto) go('fatto'); }, apply.disabled];
    else if (passo === 'fatto') main = [fatto.cta, fatto.fn];

    return (
        <AiScreen nome={nome} punti={ordine.length - 1} at={Math.min(i, ordine.length - 2)} chiave={passo} verso={verso} onClose={onClose} left={left} main={main} largo={passo === 'controlla'}>
            {passo === 'intro' && <Presentazione {...intro} />}
            {passo === 'avviso' && <Avviso />}
            {scelta?.node}
            {passo === 'chiedi' && <Chiedi testo={testo} sotto={sotto} onAsk={asked} auto={verso === 'avanti'} torna={rispondi}>{opzioni}</Chiedi>}
            {passo === 'incolla' && <Incolla value={pasted} onChange={write} copiata={copiata} testo={testo} errore={errore} app={app} />}
            {passo === 'controlla' && review}
            {passo === 'fatto' && <Fatto titolo={fatto.titolo} sotto={fatto.sotto}><Riserva ai={rispondi ? null : app} /></Fatto>}
        </AiScreen>
    );
};
