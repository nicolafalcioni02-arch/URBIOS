// Hacker mode — ciò che si legge sullo schermo: le righe prodotte dai comandi, raccolte in blocchi (domanda + risposta).
import React from 'react';
import { Avvio, Ps1 } from './Avvio';

// una colonna di soli numeri si allinea a destra
// «*» = dato incompleto, «n.d.» = nessun dato: restano nella colonna dei numeri, senza andare a capo
const NUMERO = /^([−+-]?\d[\d.,]*( ?(kg|cm|%|€|anni|punti|g))?( \*)?|n\.d\.|—)$/;

const passo = (i) => ({ '--i': Math.min(i, 24) }); // l’ordine in cui battono le righe

const Tabella = ({ righe, lancia, metti }) => {
    const tocca = (x) => (x.metti ? () => metti(x.metti) : x.cmd ? () => lancia(x.cmd, x.voluto) : null);
    const testa = righe[0].testa ? righe[0].celle : null;
    const corpo = testa ? righe.slice(1) : righe;
    const numeri = corpo[0]?.celle.map((_, i) => i > 0 && corpo.every((x) => NUMERO.test(x.celle[i])));
    const apribile = testa?.[0] === 'n' && testa[1] === 'paziente';
    const classe = (i) => (numeri?.[i] ? 'num' : undefined);
    return (
        <div className="tm-scorre">
            <table className={`tm-tab ${testa ? '' : 'elenco'} ${righe[0].griglia ? 'griglia' : ''} ${righe[0].anagrafe ? 'anagrafe' : ''} ${righe[0].fitta ? 'fitta' : ''}`}>
                {testa && <thead><tr>{testa.map((c, i) => <th key={i} className={classe(i)}>{c}</th>)}</tr></thead>}
                <tbody>
                    {corpo.map((x, n) => {
                        const nome = x.nome || x.celle[1];
                        const azione = apribile ? () => lancia(`apri ${nome}`, x.pid) : tocca(x);
                        const tasto = apribile ? 1 : x.cmd || x.metti ? 0 : -1;
                        return (
                            <tr key={n} style={passo(n)} data-scelta={azione ? (apribile ? `apri ${nome}` : '') : undefined} className={azione ? 'apribile' : undefined} onClick={azione || undefined}>
                                {x.celle.map((c, i) => <td key={i} className={x.largo === i ? 'largo' : classe(i)}>{i === tasto ? <button>{c}</button> : c}</td>)}
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};

const SCRITTO = /^(Scritto|Creato|Prenotato|Salvat|Archivio salvato|Annullato|Apro la stampa)/;
const ESITI = { warn: '[ !! ]', bad: '[ERR ]' };

const Riga = ({ x, titolo, lancia, i }) => {
    const sezione = x.tono === 'acc' && x.t === x.t.toUpperCase();
    const segno = ESITI[x.tono] || (x.tono === 'ok' && SCRITTO.test(x.t) ? '[ OK ]' : null);
    if (sezione) return <h2 className="tm-sezione">{x.t.charAt(0) + x.t.slice(1).toLowerCase()}</h2>;
    return (
        <div className={`tm-riga ${x.tono || ''} ${titolo ? 'titolo' : ''}`} style={passo(i)}>
            {segno && <b className="tm-esito">{segno}</b>}
            {x.t && <span>{x.t}</span>}
            {x.prova && <div className="tm-prove">{x.prova.map((d) => <button key={d} data-scelta="" className="tm-prova" onClick={() => lancia(d)}>{d}</button>)}</div>}
            {x.link && x.link.map(([n, url]) => <a key={n} href={url} target="_blank" rel="noopener noreferrer">{n}</a>)}
        </div>
    );
};

// righe → blocchi: ogni eco ne apre uno; le righe con le celle di seguito fanno una tabella sola
const blocchi = (log) => {
    const out = [{ eco: null, pezzi: [] }];
    log.forEach((x) => {
        if (x.tono === 'eco') return out.push({ eco: x, pezzi: [] });
        const pezzi = out[out.length - 1].pezzi, ultimo = pezzi[pezzi.length - 1];
        if (x.celle && ultimo?.tabella && !x.testa && ultimo.tabella[0].celle.length === x.celle.length) return ultimo.tabella.push(x);
        return pezzi.push(x.celle ? { tabella: [x] } : x);
    });
    return out.filter((b) => b.eco || b.pezzi.length);
};

// l’avvio c’è finché non si è fatto niente: poi lo schermo è solo di domande e risposte
export const Uscita = ({ log, lancia, metti, pazienti, demo }) => blocchi(log.some((x) => !x.benvenuto) ? log.filter((x) => !x.benvenuto) : log).map((b, n) => (
    <div className="tm-blocco" key={n}>
        {b.eco && (
            <p className="tm-comando">
                <Ps1 chi={b.eco.chi} />
                <span>{b.eco.t}</span>
            </p>
        )}
        <div className="tm-risposta">
            {b.pezzi.map((x, i) => {
                if (x.benvenuto) return <Avvio key={i} pazienti={pazienti} demo={demo} lancia={lancia} />;
                if (x.tabella) return <Tabella key={i} righe={x.tabella} lancia={lancia} metti={metti} />;
                return <Riga key={i} x={x} titolo={i === 0 && !!b.eco && (!x.tono || x.tono === 'ok')} lancia={lancia} i={i} />;
            })}
        </div>
    </div>
));
