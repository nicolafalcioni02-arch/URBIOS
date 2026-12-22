// Dato di un altro professionista: pochi campi, tutti facoltativi. Resta un dato inserito, finché non si decide di costruirci sopra un piano.
import React, { useState } from 'react';
import { esternoPieno, inOrdine, kcalEsterno, memoria, nuovoEsterno, REGIMI, TIPI_ALLENAMENTO } from '../logic/memoria';
import { giornoBreve, it, num } from '../logic/base';
import { Area, Campo, Num, Pannello, Scelta, Sel } from '../ui/parti';
import { Chiudi } from '../ui/icone';

export const Esterno = ({ p, id, ambito, dati, onChiudi, onSalva, onElimina, onCostruisci }) => {
    const vecchio = memoria(p).esterni.find((x) => x.id === id);
    const [e, setE] = useState(() => (vecchio ? { ...vecchio, carichi: vecchio.carichi || [] } : { ...nuovoEsterno(dati?.ambito || ambito || 'allenamento'), ...dati }));
    const set = (k) => (v) => setE({ ...e, [k]: v ?? '' });
    const dieta = e.ambito === 'dieta', k = kcalEsterno(e), pieno = esternoPieno(e), ordine = inOrdine(e);
    const cambia = (a) => setE({ ...nuovoEsterno(a), da: e.da, a: e.a, nota: e.nota });
    const carichi = [...e.carichi || [], { nome: '', kg: '' }];
    const scriviC = (i, patch) => setE({ ...e, carichi: carichi.map((c, j) => (j === i ? { ...c, ...patch } : c)).filter((c, j) => j < carichi.length - 1 || c.nome || c.kg) });
    return (
        <Pannello
            titolo="Dato esterno" sotto="Inserito da te, da un altro professionista. Sulla figura ha il tratto tratteggiato." onChiudi={onChiudi}
            piede={<><button className="rt-b" disabled={!pieno || !ordine || !e.da} onClick={() => onSalva(e)}>Salva</button>{vecchio && <button className="rt-p" onClick={() => onElimina(vecchio)}>Togli</button>}</>}
        >
            <form className="rt-modulo" onSubmit={(x) => { x.preventDefault(); if (pieno && ordine) onSalva(e); }}>
                <button type="submit" hidden />
                {!vecchio && <Scelta nome="Riguarda" voci={[['allenamento', 'Allenamento'], ['dieta', 'Alimentazione']]} value={e.ambito} onChange={cambia} />}
                <div className="rt-campi">
                    <Campo nome="Dal"><input type="date" value={e.da} onChange={(x) => set('da')(x.target.value)} /></Campo>
                    <Campo nome="Al" sotto={ordine ? 'vuoto = ancora in corso' : 'la fine è prima dell’inizio'}><input type="date" value={e.a} aria-invalid={!ordine || undefined} onChange={(x) => set('a')(x.target.value)} /></Campo>
                </div>
                {dieta ? (
                    <>
                        <div className="rt-campi">
                            <Campo nome="Energia"><Num data-inizio="" nome="Energia" u="kcal" value={e.kcal} onChange={set('kcal')} placeholder={k.daMacro ? it(k.kcal) : ''} /></Campo>
                            <Campo nome="Proteine"><Num nome="Proteine" u="g" value={e.p} onChange={set('p')} /></Campo>
                            <Campo nome="Carboidrati"><Num nome="Carboidrati" u="g" value={e.c} onChange={set('c')} /></Campo>
                            <Campo nome="Grassi"><Num nome="Grassi" u="g" value={e.f} onChange={set('f')} /></Campo>
                        </div>
                        {k.daMacro && <p className="rt-g">{it(k.kcal)} kcal ricavate dai grammi (4, 4 e 9 kcal per grammo).</p>}
                        <Campo nome="Regime"><Sel nome="Regime" value={REGIMI.includes(e.regime) || !e.regime ? e.regime : 'Altro'} onChange={set('regime')} voci={[['', 'Non indicato'], ...REGIMI.map((x) => [x, x])]} /></Campo>
                    </>
                ) : (
                    <>
                        <Campo nome="Tipo"><Sel nome="Tipo" value={e.tipo} onChange={set('tipo')} voci={[['', 'Non indicato'], ...TIPI_ALLENAMENTO.map((x) => [x, x])]} /></Campo>
                        <div className="rt-campi">
                            <Campo nome="Sedute a settimana"><Num data-inizio="" nome="Sedute a settimana" value={e.sedute} onChange={set('sedute')} /></Campo>
                            <Campo nome="Durata"><Num nome="Durata" u="min" value={e.minuti} onChange={set('minuti')} /></Campo>
                            <Campo nome="Volume a settimana" sotto="serie × ripetizioni × carico"><Num nome="Volume a settimana" u="kg" value={e.volume} onChange={set('volume')} /></Campo>
                        </div>
                        <h3>Carichi principali</h3>
                        <div className="rt-carichi">{carichi.map((c, i) => <div key={i}><input aria-label={`Esercizio ${i + 1}`} placeholder="Esercizio" value={c.nome} onChange={(x) => scriviC(i, { nome: x.target.value })} /><Num nome={`Carico ${i + 1}`} u="kg" value={c.kg} onChange={(v) => scriviC(i, { kg: v ?? '' })} />{i < carichi.length - 1 && <button type="button" className="rt-ic" aria-label={`Togli ${c.nome || 'la riga'}`} onClick={() => setE({ ...e, carichi: e.carichi.filter((_, j) => j !== i) })}><Chiudi size={15} /></button>}</div>)}</div>
                    </>
                )}
                <Campo nome="Note"><Area value={e.nota} onChange={set('nota')} righe={2} /></Campo>
                {vecchio && <p className="rt-g">Inserito da te il {giornoBreve(vecchio.inserito)}, da professionista esterno.</p>}
                {vecchio && <div className="rt-costruisci"><button type="button" className="rt-p" onClick={() => onCostruisci(vecchio)}>{dieta ? 'Costruisci un piano da questi valori' : 'Costruisci una scheda da qui'}</button><small>Il dato resta nello storico, con la sua origine.</small></div>}
                {num(e.minuti) > 600 && <p className="rt-g">Durata oltre 600 minuti: è a seduta, non a settimana.</p>}
            </form>
        </Pannello>
    );
};
