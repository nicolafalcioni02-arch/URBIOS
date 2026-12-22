// Faccia "Carico": la linea dei kg sollevati (o delle serie) e la scheda che la produce.
import React, { useEffect, useMemo } from 'react';
import { SETTIMANA, clamp } from './logic/peso';
import { LIMITI, fascia, levePer, manico, proietta, salvaScheda } from './logic/carico';
import { dataBreve, it, segno } from './logic/proposte';
import { schedaTitle } from '../components/patient/training/guided/trainingGuidedLogic';
import { Leva } from './ui/Leva';
import { Seduta } from './ui/Dettaglio';
import { Barra } from './ui/Barra';

const LEVE = ['pct', 'settimane', 'scarico', 'serie', 'avvio', 'da'];

export const Carico = ({ chiave, p, oggi, st, stretta, bozza, setBozza, proposta, scarta, scelto, setScelto, gesti, onUpdateDb, confermata, inProva, invito, onTirato, tenute, setTenute, esterna, apri, Linea }) => {
    const b = useMemo(() => ({ ...st.base, ...bozza }), [st, bozza]);
    const fatte = useMemo(() => (st.vuoto ? [] : st.passate.filter((x) => x.t <= oggi)), [st, oggi]);
    const dati = useMemo(() => {
        if (st.vuoto) return null;
        const programmate = st.passate.filter((x) => x.t > oggi).map((x) => ({ t: x.t, y: st.misura(x.an), scarico: x.w.kind === 'deload' }));
        const piena = st.misura(st.passate.find((x) => x.w === st.ultima)?.an || st.passate[st.passate.length - 1].an);
        const qui = st.fine > oggi && fatte.length ? fatte[fatte.length - 1] : null; // scheda in corso: conta la settimana di adesso
        const oraY = qui ? st.misura(qui.an) : piena;
        const corsa = (x) => proietta(st, x).punti;
        const pr = proietta(st, b);
        // lo scarico finale si disegna a parte: è un respiro, non la fine della salita
        const divide = (l) => (l.length > 1 && l[l.length - 1].scarico ? [l.slice(0, -1), l[l.length - 1]] : [l, null]);
        const [linea, coda] = divide(corsa(b));
        return { oraY, piena, qui, fisso: qui ? programmate : null, pr, linea, coda, rif: bozza ? divide(corsa(st.base))[0] : null, fantasma: proposta && !bozza ? divide(corsa(proposta.bozza))[0] : null, banda: fascia(st, pr.punti), mano: manico(pr.punti), corsa };
    }, [st, b, bozza, proposta, oggi, fatte]);
    const cambia = !!bozza && !st.vuoto; // qui anche il ciclo di partenza, se scelto, è una scheda nuova da confermare
    const allora = scelto != null && !st.vuoto ? [...fatte].reverse().find((x) => x.t <= scelto) || fatte[0] : null;

    const poni = (leve) => { setScelto(null); setBozza(Object.fromEntries(LEVE.map((k) => [k, { ...b, ...leve }[k]]))); };
    const scartaBozza = () => setBozza(null);
    const provaProposta = () => poni(proposta.bozza);
    const conferma = () => confermata(`Nuova scheda di ${b.settimane} settimane pronta da inviare`, salvaScheda({ st, weeks: dati.pr.weeks, onUpdateDb }), { testo: 'Apri la scheda', fai: apri });

    useEffect(() => {
        const leva = st.conKg ? 'pct' : 'serie';
        gesti.current = st.vuoto ? {} : {
            sposta: (d) => poni({ [leva]: clamp(b[leva] + d * (leva === 'pct' ? 0.5 : 1), ...LIMITI[leva]) }),
            sfoglia: (d) => { const i = allora ? fatte.indexOf(allora) : fatte.length; const n = i + d; if (n >= fatte.length) setScelto(null); else if (n >= 0) setScelto(fatte[n].t); },
            avanti: () => { if (scelto != null) return; if (cambia) conferma(); else if (proposta) provaProposta(); else poni({}); },
            scarta: scartaBozza,
        };
    });

    if (st.vuoto) return <main className="rt-inizio"><p>{p.nome} non ha ancora una scheda. Dalla prima in poi, qui si tira il carico.</p><button className="rt-si" onClick={apri}>Componi la prima scheda</button></main>;

    const { pr, mano, oraY, piena, qui, banda } = dati;
    const oltre = pr.punti.findIndex((x, i) => !x.scarico && x.y > banda[i].hi * 1.001);
    const serio = pr.avvisi.find((x) => x.level === 'warn') || pr.avvisi[0];
    const avviso = oltre >= 0 ? `Settimana ${oltre + 1}: oltre 1,3 volte la media delle ultime quattro` : serio?.level === 'warn' ? serio.text : '';
    const kg = (v) => (st.conKg ? `${it(v / 1000)} t` : `${it(v, 0)} serie`);
    const pro = !cambia && proposta;
    const diSett = (n) => `${segno(n)}%`;

    return (
        <main className="rt-corpo">
            <Linea
                chiave={chiave} oggi={oggi} stretta={stretta} passato={fatte.map((x) => ({ t: x.t, y: st.misura(x.an), scarico: x.w.kind === 'deload' }))} gruppi={fatte.map((x) => x.scheda.id)} oraY={oraY} etichetta="Carico d’arrivo"
                futuro={dati.linea} bozza={cambia} riferimento={dati.rif} fantasma={dati.fantasma} banda={banda} fisso={dati.fisso} coda={dati.coda} bordi={{ su: 'troppo, 1,3 volte', giu: 'poco, 0,8 volte' }} orizzonte={st.inizio - oggi + 9 * SETTIMANA}
                altre={tenute.map((t, i) => ({ lettera: 'AB'[i], punti: dati.corsa(t.bozza).filter((x) => !x.scarico) }))}
                piani={st.schede.filter((s) => s.t <= oggi).map((s) => ({ id: s.id, t: s.t, nome: schedaTitle(s).split(' - ')[0] }))} scelto={scelto} onScorri={setScelto}
                manico={{ t: mano.t, y: mano.y }} onTira={(x) => { poni(levePer(st, b, x)); onTirato(); }}
                fmt={kg} capo={kg(mano.y)} sottoCapo={`${dataBreve(mano.t)}, ${segno((mano.y / piena - 1) * 100, 0)}% sull’ultimo pieno`} invito={invito && !cambia ? 'Tira la linea dove vuoi arrivare' : ''}
                numero={<div><b>{st.conKg ? it(oraY / 1000) : it(oraY, 0)}</b><small>{st.conKg ? 'tonnellate' : 'serie'}</small><span>{qui ? `questa settimana, ${qui.scheda.weeks.indexOf(qui.w) + 1} di ${qui.scheda.weeks.length}` : 'a settimana, nell’ultima piena'}</span></div>}
            />
            {allora ? (
                <p className="rt-frase allora">
                    <span className="rt-leva"><b>{st.conKg ? it(allora.an.volumeLoad, 0) : it(allora.an.workSets, 0)}</b><small>{st.conKg ? 'kg sollevati' : 'serie'}</small></span>
                    <span className="rt-leva"><b>{allora.an.trainingDays}</b><small>sedute</small></span>
                    <span className="rt-leva"><b>{allora.an.workSets}</b><small>serie</small></span>
                    <span className="rt-leva"><b>{it(allora.an.minutes, 0)}</b><small>minuti</small></span>
                </p>
            ) : (
                <p className="rt-frase">
                    {qui && <span className="rt-poi">Poi</span>}
                    <Leva nome="Aumento a settimana" valore={b.pct} passo={0.5} pixel={12} mostra={diSett} unita="a settimana" cambiata={cambia && b.pct !== st.base.pct} proposta={pro?.dove === 'pct' && pro.bozza.pct !== b.pct ? diSett(pro.bozza.pct) : null} onCambia={(v) => poni({ pct: clamp(Math.round(v * 2) / 2, ...LIMITI.pct) })} />
                    <Leva nome="Ripartenza rispetto all’ultimo carico" valore={b.avvio} passo={2.5} pixel={12} mostra={(v) => (Math.round(v) === 0 ? 'stessi kg' : `${segno(v)}%`)} unita="in partenza" cambiata={cambia && b.avvio !== 0} proposta={pro?.dove === 'avvio' ? `${segno(pro.bozza.avvio)}%` : null} onCambia={(v) => poni({ avvio: clamp(Math.round(v / 2.5) * 2.5, ...LIMITI.avvio) })} />
                    <Leva nome="Durata" valore={b.settimane} pixel={18} mostra={(v) => it(v, 0)} unita="settimane" cambiata={cambia && b.settimane !== st.base.settimane} onCambia={(v) => poni({ settimane: clamp(Math.round(v), ...LIMITI.settimane) })} />
                    <Leva nome="Serie per esercizio" valore={b.serie} pixel={18} mostra={(v) => (Math.round(v) === 0 ? 'stesse' : segno(v, 0))} unita={b.serie ? 'serie per esercizio' : 'serie'} cambiata={cambia && b.serie !== 0} onCambia={(v) => poni({ serie: clamp(Math.round(v), ...LIMITI.serie) })} />
                    <button className={`rt-leva ${cambia && b.scarico !== st.base.scarico ? 'cambiata' : ''}`} aria-pressed={b.scarico} onClick={() => poni({ scarico: !b.scarico })}><b>{b.scarico ? 'con' : 'senza'}</b><small>scarico alla fine</small></button>
                </p>
            )}
            <Barra
                proposta={inProva ? null : proposta} onProva={provaProposta} onScarta={() => scarta(proposta)}
                bozza={cambia && !inProva} avviso={avviso} conferma="Conferma la nuova scheda" onConferma={conferma} onAnnulla={scartaBozza}
                origine={esterna ? `Proposta dell’altra AI: ${esterna.motivo || esterna.nome}` : serio ? serio.text : `Dal ${dataBreve(st.inizio)}, carichi arrotondati ai dischi.`}
                tenute={tenute} onTieni={() => { setTenute([...tenute, { nome: `${segno(b.pct)}%, ${b.settimane} sett.`, bozza: b }]); scartaBozza(); }} onRiprendi={(i) => { setBozza(tenute[i].bozza); setTenute(tenute.filter((_, k) => k !== i)); }}
                passato={allora ? `${allora.w.title} di «${schedaTitle(allora.scheda)}», ${dataBreve(allora.t, true)}.` : null} onRiparti={allora ? () => poni({ da: allora.w.id, avvio: 0 }) : null} onOggi={() => setScelto(null)}
            />
            <Seduta weeks={allora ? [allora.w] : qui && !cambia && !inProva ? st.attiva.weeks : pr.weeks} />
        </main>
    );
};
