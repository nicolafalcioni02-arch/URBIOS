// Gli scenari accanto al grafico: uno per riga con il suo risultato, quello scelto aperto con i campi e il conto. Se ne conferma uno, e si annulla sempre.
import React, { useState } from 'react';
import { cosaNasce, MASSIMO } from '../logic/scenario';
import { FONTE_KG } from '../logic/calcoli';
import { uDelta } from '../logic/fatti';
import { giornoBreve, isoDi, it, GIORNO, segno } from '../logic/base';
import { Num, Sel } from '../ui/parti';

export const Scenari = ({ traccia: l, scelto, scegli, scrivi, togli, conferma, nuovo, oggi }) => {
    const [grammi, setGrammi] = useState(true);
    if (!l.length) return null;
    return (
        <section className="rt-scenari" aria-label="Scenari">
            <h2>{l.length > 1 ? 'Scenari' : 'Scenario'}{l.length < MASSIMO && <button className="rt-p" onClick={nuovo}>Aggiungi un altro</button>}</h2>
            {l.map(({ sc, r }) => {
                const qui = sc.id === scelto || l.length === 1, menu = r.kcal > 0 && r.base.piano?.giorni.some((g) => g.meals.some((m) => m.items.length)), u = r.l.unita ? ` ${r.l.unita}` : '';
                return (
                    <div key={sc.id} className={`sc ${qui ? 'qui' : ''}`}>
                        <button className="riga" aria-expanded={qui} onClick={() => scegli(sc.id)}><i>{sc.nome}</i><span>{r.l.nome} {it(r.valore, r.l.dec)}{u}<small>entro il {giornoBreve(r.t)}</small></span>{(r.kcal || r.carichi) && <span className="esito"><b>{r.kcal ? it(r.kcal) : it(r.aSettimana, 1)}</b> {r.kcal ? 'kcal' : `${r.l.unita}/sett.`}{r.kcal && r.base?.kcal ? <small>{segno(r.kcal - r.base.kcal, 0)}</small> : null}</span>}</button>
                        {qui && (
                            <div className="conto">
                                <div className="campi">
                                    <label><span>Valore</span><Num nome={`Valore dello scenario ${sc.nome}`} u={r.l.unita} value={r.valore} onChange={(v) => v > 0 && scrivi({ ...sc, valore: v })} /></label>
                                    <label><span>Entro il</span><input type="date" aria-label={`Data dello scenario ${sc.nome}`} value={sc.entro} min={isoDi(oggi + 7 * GIORNO)} onChange={(e) => e.target.value && scrivi({ ...sc, entro: e.target.value })} /></label>
                                </div>
                                <dl>
                                    <div><dt>Differenza</dt><dd>{segno(r.delta, r.l.dec)}{uDelta(r.l)} in {it(r.settimane, 0)} settimane</dd></div>
                                    <div><dt>A settimana</dt><dd>{segno(r.aSettimana, 2)}{uDelta(r.l)}</dd></div>
                                    {r.energia !== undefined && <div><dt>Al giorno</dt><dd>{segno(r.energia, 0)} kcal</dd></div>}
                                    {r.kcal !== undefined && <div><dt>Piano, ora {it(r.base.kcal)} kcal</dt><dd><b>{it(r.kcal)} kcal</b></dd></div>}
                                    {r.grammi && <div><dt>Ripartizione</dt><dd><Sel nome={`Come si ripartisce lo scenario ${sc.nome}`} value={sc.macro || 'pct'} onChange={(v) => scrivi({ ...sc, macro: v })} voci={[['pct', 'Stesse percentuali'], ['proteine', 'Proteine ferme']]} /></dd></div>}
                                    {r.grammi && <div><dt>Prot., carb., grassi</dt><dd>{it(r.grammi.p)}, {it(r.grammi.c)}, {it(r.grammi.f)} g</dd></div>}
                                    {r.carichi && <div><dt>Settimana per settimana</dt><dd>{r.carichi.map((x) => it(x, 1)).join(', ')} kg</dd></div>}
                                </dl>
                                {menu && <label className="rt-spunta"><input type="checkbox" checked={grammi} onChange={(e) => setGrammi(e.target.checked)} /><span>Porta in proporzione anche i grammi del menù</span></label>}
                                <div className="az"><button className="rt-b" onClick={() => conferma(sc, { grammi })}>Conferma {sc.nome}</button><button className="rt-p" onClick={() => togli(sc.id)}>Togli</button></div>
                                <p className="rt-g">Conferma scrive l’obiettivo e apre una bozza: {cosaNasce(r)}. Il piano in uso non cambia.</p>
                                <p className="rt-g">Risultato aritmetico dei valori scritti da te. Non è una previsione. Si parte da {it(r.da.v, r.l.dec)}{u} del {giornoBreve(r.da.t)}{r.base?.kcal ? ` e da «${r.base.nome}»` : ''}.{r.energia !== undefined && ` Conto: ${FONTE_KG}${r.ipotesi ? `, ${r.ipotesi}` : ''}.`}{r.energia !== undefined && !r.base?.kcal && ' Senza un piano con le kcal si vede solo la differenza.'}{r.carichi && ' Carichi arrotondati a 2,5 kg.'}</p>
                            </div>
                        )}
                    </div>
                );
            })}
        </section>
    );
};
