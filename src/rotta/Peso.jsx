// Faccia "Peso": la linea del peso e il piano alimentare che la produce.
import React, { useEffect, useMemo, useState } from 'react';
import { GIORNO, clamp, inVigore, kcalPer, mantenimento, num, simula } from './logic/peso';
import { conKcal, conMacro, grammi, kcalMenu, riscriviMenu, salvaPiano, spostaMacro } from './logic/piatto';
import { dataBreve, it, segno } from './logic/proposte';
import { Leva } from './ui/Leva';
import { Piatto } from './ui/Dettaglio';
import { Barra } from './ui/Barra';

const ORIZZONTE = 26 * 7 * GIORNO;
const uguali = (a, b) => a.kcal === b.kcal && a.laf === b.laf && ['p', 'c', 'f'].every((k) => a.macro[k] === b.macro[k]) && !a.riallinea && !a.versione;

export const Peso = ({ chiave, p, oggi, st, stretta, bozza, setBozza, proposta, scarta, scelto, setScelto, gesti, onUpdateDb, confermata, inProva, invito, onTirato, tenute, setTenute, esterna, pesa, misura, suPaziente, apriMenu, Linea }) => {
    const [fermo, setFermo] = useState('');
    const vuoto = !!st.manca.length;
    const b = useMemo(() => (vuoto ? null : { settimane: 12, ...st.base, ...bozza }), [st, bozza, vuoto]);
    const cambia = !vuoto && !!bozza && !uguali(b, st.base);
    const fine = (x, w) => simula(st, { kcal: x.kcal, laf: x.laf, giorni: w * 7 }).kg;

    const futuri = useMemo(() => {
        if (vuoto) return null;
        const corsa = (x, giorni) => simula(st, { kcal: x.kcal, laf: x.laf, giorni, passi: 40 }).punti;
        const f = corsa(b, b.settimane * 7);
        const incerto = st.cal.sigma;
        // incertezza: quella accumulata dall'ultima pesata più quella dei giorni a venire
        const s0 = st.cal.tratti ? (incerto * Math.max(0, oggi - st.ultima.t)) / GIORNO / 7700 : 0;
        return {
            linea: f,
            rif: cambia ? corsa(st.base, b.settimane * 7) : null,
            fantasma: proposta && !cambia ? corsa(proposta.bozza, b.settimane * 7) : null,
            incerto: Math.min(6, s0 + (incerto * b.settimane * 7) / 7700),
            ventaglio: { su: simula(st, { kcal: st.limiti.max, laf: st.laf, giorni: 182, passi: 26 }).punti, giu: simula(st, { kcal: st.limiti.min, laf: st.laf, giorni: 182, passi: 26 }).punti },
            stima: st.stima,
        };
    }, [st, b, cambia, proposta, vuoto, oggi]);

    const versioneScelta = scelto != null && !vuoto ? inVigore(st.vs, scelto) : null;
    const origineMenu = (b?.versione && st.vs.find((v) => v.id === b.versione)) || st.attuale;
    // se cambia solo l'attività il piatto non si tocca
    const soloMoto = !vuoto && !b.riallinea && b.kcal === st.base.kcal && ['p', 'c', 'f'].every((k) => b.macro[k] === st.base.macro[k]);
    const giorni = useMemo(() => (vuoto ? [] : cambia && (b.versione || !soloMoto) ? riscriviMenu(origineMenu?.giorni, origineMenu?.kcal, b) : st.attuale?.giorni || []), [st, b, cambia, origineMenu, vuoto, soloMoto]);

    const poni = (leve) => { setFermo(''); setScelto(null); setBozza({ ...b, riallinea: false, ...leve }); };
    const versoMeta = (kg, settimane) => {
        const r = kcalPer(st, { kg, giorni: settimane * 7, laf: b.laf });
        const k = Math.abs(r.kcal - st.base.kcal) < 15 ? st.base.kcal : r.kcal;
        setScelto(null);
        setFermo(r.fermo ? st.limiti.perche : '');
        setBozza({ ...b, riallinea: false, ...conKcal(st, b, k), settimane });
    };
    const scartaBozza = () => { setFermo(''); setBozza(null); };
    const provaProposta = () => { setBozza({ ...b, ...proposta.bozza, proposta: proposta.id }); };
    const conferma = () => {
        const kg = Math.round(fine(b, b.settimane) * 10) / 10;
        const r = salvaPiano({ st, bozza: b, giorni, arrivo: { t: oggi + b.settimane * 7 * GIORNO, kg }, onUpdateDb });
        confermata(`Nuovo piano da ${it(b.kcal, 0)} kcal pronto da inviare`, r, { testo: 'Apri il menù', fai: apriMenu });
    };

    useEffect(() => {
        gesti.current = vuoto ? {} : {
            sposta: (d) => versoMeta(fine(b, b.settimane) + d * 0.02 * b.settimane, b.settimane),
            sfoglia: (d) => {
                if (!st.vs.length) return;
                const i = scelto == null ? st.vs.length : st.vs.indexOf(versioneScelta);
                const n = i + d;
                if (n >= st.vs.length) setScelto(null);
                else if (n >= 0) setScelto(Math.min(oggi, st.vs[n].t + GIORNO));
            },
            avanti: () => { if (scelto != null) return; if (cambia) conferma(); else if (proposta) provaProposta(); },
            scarta: scartaBozza,
        };
    });

    if (vuoto) return <Mancano p={p} st={st} misura={misura} suPaziente={suPaziente} />;

    const g = grammi(b.kcal, b.macro);
    const gBase = grammi(st.base.kcal, st.base.macro);
    const diverso = (k) => Math.abs(g[k] - gBase[k]) > b.kcal / 700;
    const kgFine = fine(b, b.settimane);
    const ritmo = (kgFine - st.kgOggi) / b.settimane;
    const avviso = fermo
        || (b.kcal < st.limiti.min && (st.protetto ? st.limiti.perche : `Sotto ${it(st.limiti.min, 0)} kcal: ${st.limiti.perche.startsWith('più') ? 'oltre l’1% del peso a settimana' : 'serve supervisione'}`))
        || (g.p / st.kgOggi > 2.6 && `${it(g.p / st.kgOggi)} g/kg di proteine sono molti`)
        || (cambia && b.kcal < st.rmr && `Sotto il metabolismo basale stimato (${it(st.rmr, 0)} kcal)`)
        || '';
    const pr = !cambia && proposta;

    return (
        <main className="rt-corpo">
            <Linea
                chiave={chiave} oggi={oggi} stretta={stretta} passato={st.ps.map((x) => ({ t: Math.min(x.t, oggi), y: x.kg }))} stima={futuri.stima} oraY={st.kgOggi} etichetta="Peso d’arrivo"
                futuro={futuri.linea} bozza={cambia} riferimento={futuri.rif} fantasma={futuri.fantasma} incerto={futuri.incerto} ventaglio={futuri.ventaglio} bordi={{ su: `${it(st.limiti.max, 0)} kcal`, giu: `${it(st.limiti.min, 0)} kcal` }}
                altre={tenute.map((t, i) => ({ lettera: 'AB'[i], punti: simula(st, { kcal: t.bozza.kcal, laf: t.bozza.laf, giorni: t.bozza.settimane * 7, passi: 40 }).punti }))}
                piani={st.vs.map((v) => ({ id: v.id, t: v.t, nome: `${it(v.kcal, 0)} kcal` }))} scelto={scelto} onScorri={setScelto} orizzonte={ORIZZONTE}
                manico={{ t: oggi + b.settimane * 7 * GIORNO, y: kgFine }}
                onTira={({ t, y }) => { versoMeta(y, clamp(Math.round((t - oggi) / GIORNO / 7), 2, 26)); onTirato(); }}
                fmt={(v) => it(v)} capo={`${it(kgFine)} kg`} sottoCapo={`${dataBreve(oggi + b.settimane * 7 * GIORNO)}, ${Math.abs(ritmo) < 0.01 ? 'peso stabile' : `${segno(ritmo, 2)} kg a settimana`}`} invito={invito && !cambia ? 'Tira la linea dove vuoi arrivare' : ''}
                numero={<Bilancia st={st} pesa={pesa} />}
            />
            {versioneScelta || scelto != null ? (
                <Allora v={versioneScelta} st={st} />
            ) : (
                <p className="rt-frase">
                    <Leva nome="Energia" valore={b.kcal} passo={10} pixel={4} mostra={(v) => it(v, 0)} unita="kcal al giorno" cambiata={b.kcal !== st.base.kcal} proposta={pr?.dove === 'kcal' ? it(pr.bozza.kcal, 0) : null} onCambia={(v) => poni(conKcal(st, b, clamp(Math.round(v / 10) * 10, 800, 6000)))} />
                    <Leva nome="Proteine" valore={g.p} passo={Math.max(1, b.kcal / 400)} mostra={(v) => it(v, 0)} unita={`g proteine, ${it(g.p / st.kgOggi)} g/kg`} cambiata={diverso('p')} proposta={pr?.dove === 'p' ? `${it(grammi(pr.bozza.kcal, pr.bozza.macro).p, 0)} g` : null} onCambia={(v) => poni(conMacro(b, spostaMacro(b.macro, 'p', (v * 400) / b.kcal)))} />
                    <Leva nome="Carboidrati" valore={g.c} passo={Math.max(1, b.kcal / 400)} mostra={(v) => it(v, 0)} unita="g carboidrati" cambiata={diverso('c')} onCambia={(v) => poni(conMacro(b, spostaMacro(b.macro, 'c', (v * 400) / b.kcal)))} />
                    <Leva nome="Grassi" valore={g.f} passo={Math.max(1, b.kcal / 900)} mostra={(v) => it(v, 0)} unita="g grassi" cambiata={diverso('f')} onCambia={(v) => poni(conMacro(b, spostaMacro(b.macro, 'f', (v * 900) / b.kcal)))} />
                    <Leva nome="Livello di attività" valore={b.laf} passo={0.05} pixel={14} mostra={(v) => it(v, 2)} unita="attività" proposta={pr?.dove === 'laf' ? it(pr.bozza.laf, 2) : null} cambiata={b.laf !== st.base.laf} onCambia={(v) => poni({ laf: clamp(Math.round(v * 100) / 100, 1.2, 2.4) })} />
                </p>
            )}
            <Barra
                proposta={inProva ? null : proposta} onProva={provaProposta} onScarta={() => scarta(proposta)}
                bozza={(cambia || !st.attuale) && !inProva} avviso={avviso} conferma={st.attuale ? 'Conferma il nuovo piano' : 'Conferma il piano'} onConferma={conferma} onAnnulla={scartaBozza}
                origine={esterna ? `Proposta dell’altra AI: ${esterna.motivo || esterna.nome}` : b.riallinea ? `Il menù passa da ${it(kcalMenu(st.attuale?.giorni), 0)} a ${it(kcalMenu(giorni), 0)} kcal.` : soloMoto ? `Il menù non cambia. Senza più movimento: ${it(fine(st.base, b.settimane))} kg.` : giorni.length && kcalMenu(giorni) ? `Il menù riscritto vale ${it(kcalMenu(giorni), 0)} kcal. Senza cambiare: ${it(fine(st.base, b.settimane))} kg.` : `Mantenimento stimato ${it(mantenimento(st, st.kgOggi, b.laf), 0)} kcal.`}
                tenute={tenute} onTieni={() => { setTenute([...tenute, { nome: `${it(b.kcal, 0)} kcal, ${it(kgFine)} kg`, bozza: b }]); scartaBozza(); }} onRiprendi={(i) => { setBozza(tenute[i].bozza); setTenute(tenute.filter((_, k) => k !== i)); }}
                passato={scelto != null ? (versioneScelta ? `Il piano del ${dataBreve(versioneScelta.t, true)}${versioneScelta.id === st.attuale?.id ? ', ancora in vigore' : ''}.` : 'In quel periodo non c’era un piano.') : null}
                onRiparti={versioneScelta && versioneScelta.id !== st.attuale?.id ? () => poni({ kcal: versioneScelta.kcal, macro: versioneScelta.macro, rif: { kcal: versioneScelta.kcal, macro: versioneScelta.macro }, laf: versioneScelta.laf || b.laf, versione: versioneScelta.id }) : null} onOggi={() => setScelto(null)}
            />
            <Piatto giorni={(scelto != null ? versioneScelta?.giorni : giorni) || []} prima={cambia && scelto == null && !b.versione ? st.attuale?.giorni : null} onApri={apriMenu} vuotoTesto={scelto != null ? 'Nessun menù in quel periodo.' : 'Il menù è ancora vuoto.'} />
        </main>
    );
};

// Il numero grande. Toccarlo è pesare: si scrive e la linea si ricalcola.
const Bilancia = ({ st, pesa }) => {
    const [v, setV] = useState(null);
    const kg = num(v);
    const valido = kg >= 25 && kg <= 300;
    const invia = () => { if (valido) pesa(kg); setV(null); };
    if (v !== null)
        return <form onSubmit={(e) => { e.preventDefault(); invia(); }}><input autoFocus inputMode="decimal" value={v} placeholder={it(st.ultima.kg)} aria-label="Peso di oggi in kg" onChange={(e) => setV(e.target.value)} onBlur={invia} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Escape') setV(null); }} /><small>kg, poi Invio</small></form>;
    return (
        <button onClick={() => setV('')} title="Scrivi il peso di oggi">
            <b>{it(st.kgOggi)}</b><small>kg</small>
            <span>{st.stimato ? <>stimati oggi, pesata {it(st.ultima.kg)} il {dataBreve(st.ultima.t)}</> : st.oggi - st.ultima.t < GIORNO ? 'pesata di oggi' : `pesata del ${dataBreve(st.ultima.t)}`}</span>
            {st.oggi - st.ultima.t >= GIORNO && <em>Scrivi il peso di oggi</em>}
        </button>
    );
};

const Allora = ({ v, st }) => {
    if (!v) return <p className="rt-frase allora">Nessun piano in vigore</p>;
    const [a, b] = [grammi(v.kcal, v.macro), grammi(st.base.kcal, st.base.macro)];
    const voce = (x, y, u) => <span className="rt-leva"><b>{it(x, 0)}</b><small>{u}</small>{Math.abs(x - y) >= 1 && v.id !== st.attuale?.id && <i className="diff">oggi {segno(y - x, 0)}</i>}</span>;
    return <p className="rt-frase allora">{voce(v.kcal, st.base.kcal, 'kcal al giorno')}{voce(a.p, b.p, 'g proteine')}{voce(a.c, b.c, 'g carboidrati')}{voce(a.f, b.f, 'g grassi')}</p>;
};

// Niente modulo: una frase con i vuoti da riempire, solo quelli che mancano.
const Mancano = ({ p, st, misura, suPaziente }) => {
    const [f, setF] = useState({});
    const campi = { peso: ['pesa', 'kg', 25, 300], altezza: ['è alto/a', 'cm', 60, 230] };
    if (p.sesso === 'F') campi.altezza[0] = 'è alta';
    if (p.sesso === 'M') campi.altezza[0] = 'è alto';
    const pronti = st.manca.every((k) => (k === 'eta' ? f.eta && new Date(f.eta) < new Date() && new Date(f.eta).getFullYear() > 1900 : num(f[k]) >= campi[k][2] && num(f[k]) <= campi[k][3]));
    const invia = (e) => {
        e.preventDefault();
        if (!pronti) return;
        if (f.eta) suPaziente((x) => ({ ...x, dataNascita: f.eta }));
        const m = Object.fromEntries(['peso', 'altezza'].filter((k) => f[k]).map((k) => [k, String(num(f[k]))]));
        if (Object.keys(m).length) misura(m, 'Misure segnate nella visita di oggi');
    };
    return (
        <form className="rt-mancano" onSubmit={invia}>
            <p>
                Oggi {p.nome}
                {st.manca.filter((k) => k !== 'eta').map((k, i, l) => <React.Fragment key={k}>{i ? ', ' : ' '}{campi[k][0]} <input autoFocus={!i} inputMode="decimal" aria-label={k} value={f[k] || ''} placeholder="000" onChange={(e) => setF({ ...f, [k]: e.target.value })} /> {campi[k][1]}</React.Fragment>)}
                {st.manca.includes('eta') && <>{st.manca.length > 1 ? ' ed' : ''} è {p.sesso === 'F' ? 'nata' : 'nato'} il <input type="date" aria-label="Data di nascita" value={f.eta || ''} onChange={(e) => setF({ ...f, eta: e.target.value })} /></>}.
            </p>
            <button className="rt-si" disabled={!pronti}>Traccia la linea <kbd>↵</kbd></button>
        </form>
    );
};
