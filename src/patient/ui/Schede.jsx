import { UrbiosLogo } from '../../brand/UrbiosLogo.jsx';
import React, { useState } from 'react';
import { useRetro } from '../aspetto.js';
import { TrainDetail } from './TrainDetail.jsx';
import { Icon, Count } from './bits.jsx';
import { BodyMap } from './BodyMap.jsx';
import { arr, dayStatus, currentWeek, fmtDay, fmtKg } from './logic.js';
import { Streak, ExProgress, Records, RpeMix } from './Progress.jsx';
import { setsByMuscle, summary, weekly, strength, MUSCLES } from './muscles.js';
import { Scena, Scelte, Perla } from './mondo/pezzi.jsx';

const ACTIVE = { bg: '#17181B', ink: '#fff' };
const OLD = { bg: '#E9E7F6', ink: '#0B0C0E' };
const LIME = '#B4E600', LIME_L = '#E9E7F6', VIOLA = '#17181B', INK = '#0B0C0E';

// Torta: quota di serie per muscolo (primi 5, il resto «altri»); i segmenti si disegnano in sequenza
const SHADES = ['#17181B', '#B4E600', '#9B8CF0', '#5E6068', '#DCD9F2', '#C9CDD4'];
const Donut = ({ sets }) => {
    const rows = Object.entries(sets).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]), tot = rows.reduce((t, r) => t + r[1], 0); if (!tot) return null;
    const top = rows.slice(0, 5), rest = rows.slice(5).reduce((t, r) => t + r[1], 0), items = [...top.map(([k, v]) => [MUSCLES[k], v]), ...(rest > 0 ? [['Altri', rest]] : [])];
    let acc = 0;
    return (
        <div className="pt-dn">
            <svg viewBox="0 0 120 120" width="150" height="150" role="img" aria-label="Muscoli">
                <mask id="pt-dn-m" maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="120"><circle className="pt-dn-m" cx="60" cy="60" r="42" fill="none" stroke="#fff" strokeWidth="30" pathLength="100" strokeDasharray="100" transform="rotate(-90 60 60)" /></mask>
                <g mask="url(#pt-dn-m)">{items.map(([n, v], i) => { const len = v / tot * 100, off = -acc; acc += len; return (
                    <circle key={n} cx="60" cy="60" r="42" fill="none" stroke={SHADES[i]} strokeWidth="24" pathLength="100" strokeDasharray={`${Math.max(0, len - 1)} ${100 - Math.max(0, len - 1)}`} strokeDashoffset={off} transform="rotate(-90 60 60)" />
                ); })}</g>
            </svg>
            <ul>{items.map(([n, v], i) => <li key={n} style={{ animationDelay: i * 80 + 'ms' }}><u style={{ background: SHADES[i] }} />{n}<b>{Math.round(v / tot * 100)}%</b></li>)}</ul>
        </div>
    );
};

export const Ring = ({ pct, ink, fg }) => { const R = 18, C = 2 * Math.PI * R; return (
    <svg className="pt-sc-r" width="44" height="44" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r={R} fill="none" stroke={ink} strokeOpacity=".2" strokeWidth="5" /><circle cx="22" cy="22" r={R} fill="none" stroke={fg || ink} strokeWidth="5" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} transform="rotate(-90 22 22)" /></svg>
); };

// Serie per settimana: barre, l'ultima (settimana corrente) in viola
const WeekBars = ({ data }) => {
    const max = Math.max(1, ...data.map((d) => d.sets)), W = 300, H = 96, bw = 32, gap = (W - bw * data.length) / (data.length - 1 || 1);
    return (
        <svg viewBox={`0 0 ${W} ${H + 38}`} className="pt-chart" role="img" aria-label="Serie per settimana">
            {data.map((d, i) => { const h = Math.max(3, d.sets / max * H), x = i * (bw + gap), cur = i === data.length - 1; return (
                <g key={i} className="pt-gr" style={{ animationDelay: i * 70 + 'ms' }}><rect x={x} y={H - h + 14} width={bw} height={h} rx="9" fill={cur ? VIOLA : LIME_L} />
                    <text x={x + bw / 2} y={H - h + 9} textAnchor="middle" className="pt-ct">{d.sets || ''}</text>
                    <text x={x + bw / 2} y={H + 30} textAnchor="middle" className="pt-ct is-m">{d.label}</text></g>
            ); })}
        </svg>
    );
};

const MuscleBars = ({ sets }) => {
    const rows = Object.entries(sets).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 6), max = rows.length ? rows[0][1] : 1;
    if (!rows.length) return null;
    return (
        <div className="pt-mus">{rows.map(([k, v], i) => (
            <div key={k} className="pt-mus-r"><span>{MUSCLES[k]}</span><i><u style={{ width: Math.max(6, v / max * 100) + '%', animationDelay: i * 70 + 'ms' }} /></i><b>{Math.round(v)}</b></div>
        ))}</div>
    );
};

const sign = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + String(Math.abs(Math.round(n * 10) / 10)).replace('.', ',');
// Forza: per ogni esercizio due barre (periodo prima / adesso) e la variazione
const Strength = ({ st }) => {
    if (!st.rows.length) return null;
    const rows = [...st.rows.slice(0, 4), ...st.rows.slice(4).slice(-1)], max = Math.max(...rows.map((r) => r.cur));
    return (
        <div className="pt-sx">{rows.map((r, i) => (
            <div key={r.name} className="pt-sx-r"><span>{r.name}</span><b className={r.pct >= 0 ? 'is-up' : 'is-dn'}>{sign(r.pct)}%</b>
                <i><u className="is-old" style={{ width: r.old / max * 100 + '%', animationDelay: i * 80 + 'ms' }} /></i>
                <i><u style={{ width: r.cur / max * 100 + '%', animationDelay: i * 80 + 60 + 'ms' }} /></i></div>
        ))}</div>
    );
};

// Tab Schede. In prima vista la scheda attiva (TrainDetail, ogni scheda è una visita, es. «Mesociclo 1») con i tasti «Analisi» e archivio.
// Analisi e archivio sono schermate a parte. L'analisi: riepilogo, omino, grafici, tutto calcolato dal diario del telefono. Senza scheda attiva si apre lì.
export const Schede = ({ rt, docs, onOpen, onStart, vista0 = 'scheda', onBack }) => {
    const log = rt.log.get(), [range, setRange] = useState(7), [tab, setTab] = useState('a');
    const retro = useRetro(), [vista, setVista] = useState(vista0);   // 'scheda' | 'analisi' | 'archivio'
    const active = [], archive = [];
    for (const meta of docs.filter((d) => d.kind === 'training')) {
        const doc = rt.docs.get(meta.docId), weeks = arr(doc && doc.body && doc.body.settimane); if (!weeks.length) continue;
        const all = weeks.flatMap((wk, w) => arr(wk.giorni).map((day, di) => ({ w, di, st: dayStatus(log, meta.docId, w, di, day) })));
        const fatti = all.filter((x) => x.st.state === 'done').length;
        if (all.length && fatti === all.length) { archive.push({ meta, last: all.map((x) => x.st.date).sort().pop() }); continue; }
        const w = currentWeek(log, meta.docId, weeks), nxt = all.find((x) => x.w === w && x.st.state !== 'done');
        active.push({ meta, last: all.map((x) => x.st.date).filter(Boolean).sort().pop() || null, pct: all.length ? fatti / all.length : 0, open: { name: 'train', id: meta.docId, w, d: nxt ? nxt.di : 0 } });
    }
    // una sola scheda attiva: la più recente non finita; le altre non finite diventano «vecchie»
    active.sort((a, b) => (b.meta.at || 0) - (a.meta.at || 0) || (b.meta.rev || 0) - (a.meta.rev || 0));
    for (const x of active.splice(1)) archive.push({ meta: x.meta, last: x.last, pct: x.pct, open: x.open });
    archive.sort((a, b) => String(b.last || '').localeCompare(String(a.last || '')));
    const sets = setsByMuscle(log.hist, range), sm = summary(log.hist, range), lav = Object.values(sets).filter((v) => v > 0).length;
    const st = strength(log.hist, range), wk = weekly(log.hist, 6), hasData = sm.sets > 0 || wk.some((x) => x.sets > 0);
    // testata delle schermate interne (retrò), con la freccia per tornare alla scheda
    const torna = onBack || (() => setVista('scheda'));
    const testa = (titolo) => <div className="pt-sp-top"><header className="rt-bar rt-sk-bar"><button type="button" aria-label="Torna alla scheda" onClick={torna}><Icon name="back" size={18} /></button><b>{titolo}</b></header></div>;
    if (!retro && vista === 'archivio') return (
        <Scena t="Archivio" onBack={torna} dida={archive.length === 1 ? '1 scheda finita' : `${archive.length} schede finite`}>
            <div className="sc-righe">
                {archive.map((a) => (
                    <button key={a.meta.docId} type="button" className="sc-riga" onClick={() => onOpen({ name: 'percorso', id: a.meta.docId })}>
                        <Perla chiara><Icon name="archive" size={20} /></Perla>
                        <span><b>{a.meta.title || 'Scheda'}</b><small>{a.last ? 'Ultima volta ' + fmtDay(a.last) : 'Mai iniziata'}{a.pct ? ', ' + Math.round(a.pct * 100) + '% fatta' : ''}</small></span>
                        <Icon name="chev" size={18} />
                    </button>
                ))}
            </div>
        </Scena>
    );
    if (!retro) {
        // niente forma in testa: qui servono subito calendario e grafici
        const VOCI = [['a', 'Allenamenti'], ['s', 'Serie'], ['m', 'Muscoli'], ['f', 'Forza']], top = Object.entries(sets).sort((x, y) => y[1] - x[1])[0];
        const periodo = ` negli ultimi ${range} giorni`;
        const frase = tab === 's' ? sm.sets + ' serie fatte' + periodo
            : tab === 'm' ? lav + (lav === 1 ? ' muscolo allenato' : ' muscoli allenati') + periodo
            : tab === 'f' ? (st.avg != null ? 'Forza ' + sign(st.avg) + '%' + periodo : 'Servono due periodi per il confronto') : null;
        return (
            <Scena t="Analisi" onBack={torna} dida={frase}
                scelte={<>
                    <Scelte etichetta="Che cosa" i={VOCI.findIndex((v) => v[0] === tab)} onScegli={(i) => setTab(VOCI[i][0])} voci={VOCI.map((v) => ({ t: v[1] }))} />
                    {tab !== 'a' && <Scelte etichetta="Periodo" i={range === 7 ? 0 : 1} onScegli={(i) => setRange(i ? 30 : 7)} voci={[{ t: '7 giorni' }, { t: '30 giorni' }]} />}
                </>}>
                <div key={tab + range}>
                    {tab === 'a' && <div className="pg pg-lt"><Streak log={log} /></div>}
                    {(tab === 'a' || tab === 's') && !hasData && <p className="sc-vuoto">Dopo il primo allenamento qui trovi sedute e serie.</p>}
                    {tab === 's' && hasData && <><div className="pt-cd"><WeekBars data={wk} /></div><div className="pg pg-lt"><RpeMix hist={log.hist} /></div></>}
                    {tab === 'm' && <>{top && top[1] > 0 ? <p className="pg-cap"><em>{MUSCLES[top[0]]}</em> è il muscolo più lavorato</p> : null}<div className="pt-cd"><BodyMap sets={sets} full={range === 7 ? 10 : 40} /></div><div className="pt-cd"><MuscleBars sets={sets} /></div></>}
                    {tab === 'f' && <div className="pg pg-lt"><ExProgress hist={log.hist} /><Records hist={log.hist} /></div>}
                </div>
            </Scena>
        );
    }
    if (vista === 'archivio') return (
        <div className="pt-sp">
            {testa('Archivio')}
            <div className="pt-sp-bot pt-td-bot"><svg className="pt-td-wave" viewBox="0 0 400 30" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30V15C40 -3 90 -3 135 13S230 31 275 14 360 -2 400 12V30Z" fill="#fff" /></svg><div className="pt-sp-scroll">
                <div className="pt-arc" data-win="archivio.lst">
                    {archive.map((a) => (
                        <button key={a.meta.docId} type="button" className="pt-arc-r" onClick={() => onOpen({ ...(a.open || { name: 'train', id: a.meta.docId, w: 0, d: 0 }), da: 'archivio' })}>
                            <span><b>{a.meta.title || 'Scheda'}</b><small>{a.last ? 'Ultima volta ' + fmtDay(a.last) : 'Mai iniziata'}{a.pct ? ', ' + Math.round(a.pct * 100) + '% fatta' : ''}</small></span>
                            <Icon name="chev" size={18} />
                        </button>
                    ))}
                </div>
            </div></div>
        </div>
    );
    // in prima vista c'è la scheda, l'analisi sta in una seconda schermata
    if (active.length && vista === 'scheda') {
        const o = active[0].open;
        return (
            <TrainDetail key={o.id} rt={rt} id={o.id} w0={o.w} d0={o.d} onStart={onStart} azioni={<>
                    <button type="button" className="rt-sk-an pt-td-an" onClick={() => setVista('analisi')}><Icon name="chart" size={16} />Analisi</button>
                    {archive.length > 0 && <button type="button" className="pt-td-ar" aria-label="Vecchie schede" onClick={() => setVista('archivio')}><Icon name="archive" size={18} /></button>}
                </>} />
        );
    }
    return (
        <div className="pt-sp">
            {active.length || onBack ? testa('Analisi') : (
                <div className="pt-sp-top">
                    <div className="pt-sp-list">
                        <div className="pt-sh-row">
                            <button type="button" className="pt-sc" style={{ background: ACTIVE.bg, color: ACTIVE.ink }} disabled={!active.length} onClick={() => onOpen(active[0].open)}>
                                <UrbiosLogo size={40} /><b>{(active.length && active[0].meta.title) || 'Scheda'}</b><Icon name="chev" size={18} />
                            </button>
                            {archive.length > 0 && <button type="button" className="pt-sh-arc" aria-label="Vecchie schede" onClick={() => setVista('archivio')}><Icon name="archive" size={22} /></button>}
                        </div>
                    </div>
                </div>
            )}
            <div className="pt-sp-bot pt-td-bot"><svg className="pt-td-wave" viewBox="0 0 400 30" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30V15C40 -3 90 -3 135 13S230 31 275 14 360 -2 400 12V30Z" fill="#fff" /></svg><div className="pt-sp-scroll">
                <button type="button" className="pt-rng" aria-label={`Periodo: ultimi ${range} giorni. Tocca per cambiare`} onClick={() => setRange(range === 7 ? 30 : 7)}><b key={range}>{range} giorni</b><Icon name="swap" size={14} /></button>
                <div className="pt-tiles is-sel" role="tablist">
                    {[['a', sm.workouts, 'Sedute'], ['s', sm.sets, 'Serie'], ['m', lav, 'Muscoli']].map(([k, n, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'is-on' : ''} onClick={() => setTab(k)}><b><Count n={n} /></b><span>{l}</span></button>)}
                    <button type="button" role="tab" aria-selected={tab === 'f'} className={tab === 'f' ? 'is-on' : ''} onClick={() => setTab('f')}><b>{st.avg != null ? sign(st.avg) + '%' : '–'}</b><span>Forza</span></button>
                </div>
                <div className="pt-stage" key={tab + range}>
                    {tab === 'a' && <div className="pg pg-lt"><Streak log={log} /></div>}
                    {(tab === 'a' || tab === 's') && !hasData && <p className="pt-sp-e">Dopo il primo allenamento qui trovi sedute e serie.</p>}
                    {tab === 's' && hasData && <><div className="pt-cd"><WeekBars data={wk} /></div><div className="pg pg-lt"><RpeMix hist={log.hist} /></div></>}
                    {tab === 'm' && <><div className="pt-cd"><BodyMap sets={sets} full={range === 7 ? 10 : 40} /></div><div className="pt-cd"><MuscleBars sets={sets} /></div></>}
                    {tab === 'f' && <><div className="pg pg-lt"><ExProgress hist={log.hist} /><Records hist={log.hist} /></div>{st.avg == null && <p className="pt-sp-e">Servono due periodi per il confronto</p>}</>}
                </div>
                {tab === 'm' && (() => { const top = Object.entries(sets).sort((x, y) => y[1] - x[1])[0]; return top && top[1] > 0 ? <p className="pg-cap"><em>{MUSCLES[top[0]]}</em> è il muscolo più lavorato</p> : null; })()}
            </div></div>
        </div>
    );
};
