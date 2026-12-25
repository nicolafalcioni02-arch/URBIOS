import React, { useEffect, useRef, useState } from 'react';
import { Lettere, Freccia } from '../../views/ProfileSetupPhone.jsx';
import { Palco, useMondo } from './mondo/Mondo.jsx';
import { scritta, sferaGiorno, sciame } from './mondo/forme.js';
import { volo, partenza, anello, orbite, nastri, tre, cuore, farfalla, tromba, fuochi, tazza, ciotola, mela, luna, atleta, aereo } from './mondo/figure/index.js';
import { getNome, setNome } from './nome.js';
import { UrbiosLogo } from '../../brand/UrbiosLogo.jsx';
import { Firma } from './bits.jsx';

// Primo avvio (nessun accesso creato su questo telefono): il logo, poi la presentazione di URBIOS, che va avanti da
// sola (si scorre solo dove c'è da leggere), e infine il nome. Al nome le bollicine scrivono quello che digiti.
const forma = (nome) => ({ chiave: 'nome:' + nome, crea: (n) => ({ ...scritta(n, nome), sciame: true }), vortice: .3 });
const LEI = { chiave: 'sfera-giorno', crea: sferaGiorno };
// le scene della presentazione, in fila, e cosa fa lei in ognuna: una o più figure (`mondo/figure/`), una dopo l'altra
const SLIDE = ['show', 'saluto', 'percorso', 'giochi', 'tavola'];
const PASSI = ['ciao', ...SLIDE, 'nome'];
const SCENE = {
    show: [volo],
    saluto: [{ chiave: 'parla:Ciaoo!!', crea: (n) => sferaGiorno(n, 'Ciaoo!!'), vortice: 0, dura: 4.4 }],
    percorso: [{ chiave: 'bv-sciame', crea: sciame }],   // senza `dura`: c'è da leggere, aspetta il dito
    giochi: [tre, cuore, farfalla, tromba, fuochi],
    // cosa sa diventare: prima la parola al centro, con lei che ci gira intorno (la cornice), poi la inghiotte e diventa la figura
    tavola: [[anello, tazza, 'A', '*colazione'], [orbite, ciotola, 'A', '*pranzo'], [nastri, mela, 'Allo', '*spuntino'], [anello, luna, 'E a', '*cena'], [orbite, atleta, 'In', '*palestra', 'con te'], [nastri, aereo, 'E porta i tuoi', '*messaggi']]
        .flatMap(([cornice, figura, ...righe]) => [{ ...cornice, righe }, { ...figura, righe }]),
};
const TITOLO = ['Ti presentiamo'];   // il nome lo scrive lei, con le sue sferette (figure/volo.js)
// Le parole al centro della scena (`*` = la riga grande): nascono una lettera alla volta e poi se ne vanno per mano di lei,
// `sale` = le fa posto e resta sopra di lei, `risucchiata` quando si richiude per diventare la figura. I tempi sono in app.css.
const Scritta = ({ righe, modo, etichetta }) => {
    let n = 0;
    return (
        <h1 className={'pr-scena ' + modo} aria-label={etichetta || righe.join(' ').replace('*', '')}>
            {righe.map((r, y) => {
                const lettere = [...r.replace('*', '')], meta = (lettere.length - 1) / 2;
                return <span key={y} className={r[0] === '*' ? 'grande' : ''} aria-hidden="true">{lettere.map((l, x) => (
                    <i key={x} style={{ '--n': n++, '--c': x - meta, '--v': (lettere.length - 1 - x) / lettere.length, '--y': y - (righe.length - 1) / 2, '--caso': ((x * 7 + y * 5) % 11) / 5 - 1 }}>{l}</i>
                ))}</span>;
            })}
        </h1>
    );
};

// `da` = dove si era arrivati chiudendo l'app (`ingresso.js`): si riprende da lì, ma lo show nasce dal logo e riparte dal logo
export const Benvenuto = ({ da = '', onPasso, onStart }) => {
    const [inizio] = useState(PASSI.includes(da) && da !== 'show' ? da : 'ciao');
    const [passo, setPasso] = useState(inizio), [f, setF] = useState(0), [salta, setSalta] = useState(0);
    const [nome, setN] = useState(getNome), [ciao, setCiao] = useState(false), [giro, setGiro] = useState(0);
    const scena = SCENE[passo]?.[f], logo = useRef(null), [via, setVia] = useState(null);
    const intro = SLIDE.includes(passo), ultima = passo === 'nome', x0 = useRef(null);
    const mondo = useMondo(), [scritto, setScritto] = useState(() => getNome().split(' ')[0]);
    useEffect(() => { const t = setTimeout(() => setScritto(nome.trim().split(/\s+/)[0]), 250); return () => clearTimeout(t); }, [nome]);
    // mentre si vede il logo si preparano le figure dello show, così poi scorre liscio
    const prepara = passo === 'ciao' || (inizio !== 'ciao' && intro);
    useEffect(() => (prepara ? mondo.prepara([...(passo === 'ciao' ? SCENE.show : []), ...SCENE.giochi, ...SCENE.tavola]) : undefined), [prepara]); // eslint-disable-line react-hooks/exhaustive-deps
    // la guida all'installazione copre questa schermata: quando si chiude, le animazioni ripartono
    useEffect(() => {
        const via = () => { mondo.pioggia(); setGiro((g) => g + 1); };
        window.addEventListener('urbios:installa-chiusa', via);
        return () => window.removeEventListener('urbios:installa-chiusa', via);
    }, []);
    useEffect(() => { if (!ciao) return undefined; const t = setTimeout(onStart, 2400); return () => clearTimeout(t); }, [ciao]); // eslint-disable-line react-hooks/exhaustive-deps
    // il logo della prima schermata va in pezzi: la figura parte da dove sta lui, che intanto sfuma
    const parti = () => {
        const r = logo.current?.querySelector('svg')?.getBoundingClientRect();
        partenza.logo = r?.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2, w: Math.min(r.width, r.height) } : null;
        setVia(partenza.logo); vai(1);
    };
    useEffect(() => { onPasso?.(passo); }, [passo]); // eslint-disable-line react-hooks/exhaustive-deps
    // un tocco qualsiasi durante la presentazione mostra «Salta» per qualche secondo
    useEffect(() => { if (!salta) return undefined; const t = setTimeout(() => setSalta(0), 4500); return () => clearTimeout(t); }, [salta]);
    const alNome = () => { setSalta(0); setF(0); setPasso('nome'); };
    const vai = (d) => { const p = PASSI[PASSI.indexOf(passo) + d]; if (p) { setF(0); setPasso(p); } };
    useEffect(() => {
        if (!scena?.dura) return undefined;
        const t = setTimeout(() => (f < SCENE[passo].length - 1 ? setF(f + 1) : vai(1)), scena.dura * 1000);
        return () => clearTimeout(t);
    }, [passo, f]); // eslint-disable-line react-hooks/exhaustive-deps
    // col dito verso sinistra si va avanti, verso destra si torna indietro
    const giu = (e) => { x0.current = e.clientX; };
    const su = (e) => { const d = x0.current == null ? 0 : e.clientX - x0.current; x0.current = null; if (!ultima && Math.abs(d) > 45) { if (passo === 'ciao' && d < 0) parti(); else vai(d < 0 ? 1 : -1); } else if (intro && !e.target.closest('button')) setSalta((n) => n + 1); };
    const entra = (v) => { if (document.activeElement) document.activeElement.blur(); setNome(v); setCiao(true); };
    const avanti = (e) => { e.preventDefault(); if (passo === 'ciao') parti(); else if (ultima && nome.trim()) entra(nome); };
    if (ciao) {
        const primo = nome.trim().split(/\s+/)[0];
        return (
            <section className="pb pb-ciao" role="status">
                <Firma />
                <div className="pb-arte"><Palco dentro {...LEI} etichetta="URBIOS" /></div>
                <h1 className="pb-t" aria-label={primo ? 'Ciao, ' + primo : 'Ciao'}><Lettere testo={primo ? 'Ciao, ' + primo : 'Ciao!'} /></h1>
                <p className="pb-s">Ti preparo l’app.</p>
            </section>
        );
    }
    return (
        <form className={'pb' + (intro ? ' pb-intro' : '')} key={giro} onSubmit={avanti} onPointerDown={giu} onPointerUp={su} onPointerCancel={() => { x0.current = null; }}
            onKeyDown={(e) => { if (intro && e.key === 'ArrowRight') vai(1); }}>
            {/* nella prima c'è già il logo grande */}
            <header className="pb-h">{passo !== 'ciao' && <Firma />}</header>
            <div className="pb-corpo">
                {passo === 'show' && <Scritta righe={TITOLO} modo="sale" etichetta="Ti presentiamo URBIOS" />}
                {scena?.righe && <Scritta key={scena.righe.join()} righe={scena.righe} modo="risucchiata" />}
                <div ref={logo} className={'pb-arte' + (intro ? ' pr-dietro' : '')}>{passo === 'ciao'
                    ? <UrbiosLogo size={220} className="pb-logo" />
                    : <Palco dentro {...(scena || (scritto ? forma(scritto) : LEI))} etichetta={ultima && scritto ? scritto : passo === 'saluto' ? 'Ciaoo!!' : scena?.etichetta || 'URBIOS'} />}</div>
                {passo === 'show' && via && <span className="pr-logo-via" style={{ left: via.x, top: via.y, width: via.w, height: via.w }} aria-hidden="true"><UrbiosLogo size={via.w} /></span>}
                {passo === 'percorso' && (
                    <h1 className="pr-t pr-mezzo" aria-label="E sarà con te per tutto il tuo percorso!!">
                        <span>E sarà con te</span><span>per tutto il tuo</span><span>percorso!!</span>
                        <small>(non lasciarla sola,<br />è mooolto permalosa)</small>
                    </h1>
                )}
                {passo === 'ciao' && (
                    <div className="pb-testi">
                        <h1 className="pb-t" aria-label="Qui comincia il tuo percorso"><Lettere testo="Qui comincia il tuo percorso" /></h1>
                        <p className="pb-s">Il piano del tuo professionista, sempre con te.</p>
                    </div>
                )}
                {ultima && (
                    <div className="pb-testi">
                        <h1 className="pb-t" aria-label="Come ti chiami?"><Lettere testo="Come ti chiami?" /></h1>
                        <input className="pb-in" type="text" autoComplete="given-name" autoCapitalize="words" enterKeyHint="go" maxLength={30} placeholder="Nome" aria-label="Il tuo nome" value={nome} onChange={(e) => setN(e.target.value)} />
                    </div>
                )}
            </div>
            {intro ? (
                <footer className="pb-f pr-f">
                    <span className="pb-punti" aria-hidden="true">{SLIDE.map((x) => <i key={x} className={x === passo ? 'on' : ''} />)}</span>
                    <button type="button" className={'pr-scorri' + (passo !== 'percorso' ? ' is-via' : '')} onClick={() => vai(1)}>Scorri <Freccia /></button>
                    <button type="button" className={'pr-salta' + (salta ? ' is-su' : '') + (passo === 'percorso' ? ' is-lato' : '')} tabIndex={salta ? 0 : -1} aria-hidden={!salta} onClick={alNome}>Salta</button>
                    {/* per VoiceOver, che si prende lo scorrimento e i tocchi */}
                    {passo !== 'percorso' && <button type="button" className="pr-voce" onClick={() => vai(1)}>Avanti</button>}
                    <button type="button" className="pr-voce" onClick={alNome}>Salta la presentazione</button>
                </footer>
            ) : (
                <footer className="pb-f">
                    <button type="submit" className="pt-cta" disabled={ultima && !nome.trim()}>{ultima ? 'Entra' : 'Iniziamo'} <Freccia /></button>
                    <button type="button" className={'pb-dopo' + (ultima ? '' : ' is-via')} tabIndex={ultima ? 0 : -1} onClick={() => entra('')}>Preferisco non dirlo</button>
                </footer>
            )}
        </form>
    );
};
