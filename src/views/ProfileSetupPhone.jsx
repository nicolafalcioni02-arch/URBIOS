import React, { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ShaderCanvas } from '../components/visuals/ShaderCanvas';
import { TITOLI, titoloProf, nomeProf } from '../logic/titolo';
import './profileSetup.css';

// Primo accesso dal telefono: una domanda per schermata. La sfera di URBIOS resta al centro e reagisce a tutto:
// salta a ogni domanda, ingoia le lettere che scrivi e le scelte che tocchi, alla fine si apre ed entra nell'app.
// I dati (form) e il salvataggio stanno in ProfileSetup, la versione da computer.
const QUALIFICHE = ['Biologo nutrizionista', 'Dietista', 'Medico nutrizionista'];
const NOME_PROPRIO = { autoCapitalize: 'words', autoCorrect: 'off', spellCheck: false };

const STEPS = [
    { id: 'ciao', q: 'Presentati', hint: 'Poche domande, una alla volta.' },
    { id: 'nome', q: 'Come ti chiami?', input: { ...NOME_PROPRIO, autoComplete: 'given-name', placeholder: 'Nome' }, required: true },
    { id: 'cognome', q: 'E il cognome?', input: { ...NOME_PROPRIO, autoComplete: 'family-name', placeholder: 'Cognome' }, required: true },
    { id: 'titolo', q: 'Come ti chiamano in studio?' },
    { id: 'titolo_professionale', q: 'Che cosa fai?', input: { autoCapitalize: 'sentences', placeholder: 'La tua qualifica' }, icona: 'laurea' },
    { id: 'numero_albo', q: 'Il tuo numero di albo?', hint: 'Se non ce l’hai, salta pure.', input: { autoCapitalize: 'characters', autoCorrect: 'off', placeholder: 'Numero' }, icona: 'tessera' },
    { id: 'email', q: 'La tua email', hint: 'Finisce sui documenti che consegni.', input: { type: 'email', autoComplete: 'email', autoCapitalize: 'none', autoCorrect: 'off', placeholder: 'nome@esempio.it' }, icona: 'busta' },
    { id: 'telefono', q: 'E un telefono?', hint: 'Quello che vuoi dare ai pazienti.', input: { type: 'tel', autoComplete: 'tel', placeholder: 'Numero' }, icona: 'cornetta' },
    { id: 'fine', hint: 'Puoi cambiare ogni cosa in Impostazioni.' },
];
const LAST = STEPS.length - 1;

// dove stanno le tre macchie di colore a ogni passo: [x in vw, y in vh, grandezza]
const MACCHIE = [
    [[35, -12, 1], [-45, 18, 1], [25, 62, 1]],
    [[-20, -8, 1.15], [40, 30, .8], [-30, 60, 1]],
    [[30, 4, .9], [-35, -5, 1.2], [20, 50, 1.15]],
    [[-35, 20, 1.2], [35, -10, 1], [10, 70, .9]],
    [[20, -15, 1.2], [-40, 45, 1], [40, 45, .85]],
    [[-25, 0, .9], [30, 15, 1.2], [-20, 65, 1.1]],
    [[40, 18, 1.05], [-30, -8, .9], [0, 55, 1.25]],
    [[-10, -14, 1.25], [40, 40, 1], [-35, 48, .9]],
    [[0, -5, 1.4], [-25, 40, 1.2], [30, 40, 1.2]],
];
const TINTE = ['var(--lime)', 'var(--lilla)', 'var(--ink)'];

const ICONE = {
    persona: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4.5 20c.8-3.8 3.800-5.500 7.500-5.500s6.700 1.700 7.500 5.500'],
    laurea: ['M2 9l10-5 10 5-10 5z', 'M6 11.500V16c0 1.500 2.700 3 6 3s6-1.500 6-3v-4.500', 'M22 9v6'],
    tessera: ['M3 6.500h18v11H3z', 'M8.500 11.500a1.700 1.700 0 1 0 0-3.400 1.700 1.700 0 0 0 0 3.400z', 'M5.800 15c.5-1.400 1.500-2 2.700-2s2.200.6 2.700 2', 'M14 10.500h4M14 13.500h3'],
    busta: ['M3 6h18v12H3z', 'M3.500 6.800L12 13l8.500-6.200'],
    cornetta: ['M6 3.500l3 .5 1.500 4-2 1.500a12 12 0 0 0 6 6l1.500-2 4 1.500.5 3c-.5 1.500-2 2.500-3.500 2.500C9.500 20 4 14.500 3.500 7c0-1.500 1-3 2.500-3.500z'],
    spunta: ['M5 12.500l4.500 4.500L19 7.500'],
};

const Icona = ({ nome }) => (
    <svg className="pf-icona" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {ICONE[nome].map((d, i) => <path key={d} d={d} pathLength="1" style={{ animationDelay: `${.15 + i * .18}s` }} />)}
    </svg>
);

export const Freccia = ({ back }) => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={back ? { transform: 'scaleX(-1)' } : undefined}>
        <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
);

// il titolo entra una lettera alla volta, rimbalzando
export const Lettere = ({ testo, da = 0 }) => {
    let n = da;
    return testo.split(' ').map((parola, i) => (
        <React.Fragment key={`${parola}-${i}`}>
            <span className="pf-w" aria-hidden="true">{[...parola].map((l, j) => <span key={j} style={{ animationDelay: `${.12 + n++ * .032}s` }}>{l}</span>)}</span>{' '}
        </React.Fragment>
    ));
};

export const Sfondo = ({ step }) => (
    <div className="pf-sfondo" aria-hidden="true">
        {MACCHIE[step].map(([x, y, k], i) => <span key={i} style={{ transform: `translate(${x}vw, ${y}vh) scale(${k})` }}><i /></span>)}
        {Array.from({ length: 11 }, (_, i) => <b key={i} style={{ '--x': `${(i * 37 + 6) % 96}%`, '--s': `${6 + (i * 7) % 16}px`, '--t': `${7 + (i * 3) % 8}s`, '--r': `${-(i * 1.7)}s` }} />)}
    </div>
);

const inBolla = (step, form) => {
    const iniziale = (s) => (s || '').trim().charAt(0).toUpperCase();
    const s = STEPS[step];
    const sigla = iniziale(form.nome) + iniziale(form.cognome);
    if (s.id === 'ciao') return { testo: 'Ciao', tipo: 'is-ciao' };
    if (s.id === 'nome' || s.id === 'cognome') return sigla ? { testo: sigla } : { icona: 'persona' };
    if (s.id === 'titolo') return form.titolo ? { testo: form.titolo, tipo: 'is-titolo' } : { icona: 'persona' };
    if (s.id === 'fine') return { testo: sigla };
    return { icona: s.icona };
};

// ---- effetti: elementi usa e getta animati dal browser, fuori da React ----
const calmo = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const usaEGetta = (dove, classe, stile, fotogrammi, opzioni, dopo) => {
    if (!dove?.animate || calmo()) return;
    const el = document.createElement('span');
    el.className = classe;
    Object.entries(stile).forEach(([k, v]) => (k === 'testo' ? (el.textContent = v) : el.style.setProperty(k, v)));
    dove.appendChild(el);
    el.animate(fotogrammi, { fill: 'both', ...opzioni }).onfinish = () => { el.remove(); dopo?.(); };
};

// dove finisce il testo scritto in un campo centrato (per far partire la lettera da lì)
let righello;
const puntaTesto = (campo) => {
    righello = righello || document.createElement('canvas').getContext('2d');
    const s = getComputedStyle(campo);
    righello.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    const r = campo.getBoundingClientRect();
    return { x: r.left + r.width / 2 + Math.min(righello.measureText(campo.value).width, r.width) / 2, y: r.top + r.height / 2 - 4 };
};

export const ProfileSetupPhone = ({ form, set, onSave }) => {
    const [step, setStep] = useState(0);
    const [uscita, setUscita] = useState(false);
    const panels = useRef([]);
    const bolla = useRef(null);
    const palco = useRef(null);
    const voli = useRef(null);
    const attesa = useRef(0);
    useEffect(() => () => clearTimeout(attesa.current), []);

    const s = STEPS[step];
    const value = (form[s.id] || '').trim();
    const valido = s.id === 'email' ? !value || /^\S+@\S+$/.test(value) : !s.required || (!!value && !(s.id === 'nome' && value === 'Dottore'));
    const vuoto = step > 0 && step < LAST && !s.required && !value;
    const largo = step === 0 || step === LAST;
    const dentro = inBolla(step, form);

    const boccone = () => {
        bolla.current?.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.16, .9)' }, { transform: 'scale(.94, 1.07)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' });
    };

    // la sfera salta, si allunga e ricade; intorno schizzano goccioline
    const salto = (verso) => {
        if (calmo()) return;
        bolla.current?.animate?.([
            { transform: 'none' },
            { transform: `translateY(-34px) scale(.86, 1.16) rotate(${verso * 26}deg)`, offset: .35 },
            { transform: `translateY(8px) scale(1.18, .84) rotate(${verso * -8}deg)`, offset: .62 },
            { transform: 'translateY(-6px) scale(.96, 1.05)', offset: .8 },
            { transform: 'none' },
        ], { duration: 760, easing: 'ease-in-out' });
        const d = palco.current?.offsetWidth || 160;
        for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2;
            const r = d * (i % 2 ? .72 : .95);
            usaEGetta(palco.current, 'pf-goccia', { background: TINTE[i % 3], width: `${i % 3 === 2 ? 7 : 12}px`, height: `${i % 3 === 2 ? 7 : 12}px` },
                [{ transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * r}px), calc(-50% + ${Math.sin(a) * r}px)) scale(.2)`, opacity: 0 }],
                { duration: 750, delay: 180, easing: 'cubic-bezier(.22, 1, .36, 1)' });
        }
    };

    // un testo parte da un punto, fa un arco e finisce dentro la sfera
    const lancia = (testo, da) => {
        const strato = voli.current?.getBoundingClientRect();
        const meta = bolla.current?.getBoundingClientRect();
        if (!strato || !meta) return;
        const [x0, y0] = [da.x - strato.left, da.y - strato.top];
        const [x1, y1] = [meta.left + meta.width / 2 - strato.left, meta.top + meta.height / 2 - strato.top];
        const punto = (x, y, k) => `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${k})`;
        usaEGetta(voli.current, 'pf-volante', { testo }, [
            { transform: punto(x0, y0, 1), opacity: 1 },
            { transform: punto((x0 + x1) / 2 + (x0 > x1 ? 46 : -46), Math.min(y0, y1) + Math.abs(y0 - y1) * .25, 1.5), opacity: 1, offset: .45 },
            { transform: punto(x1, y1, .25), opacity: .2 },
        ], { duration: 560, easing: 'cubic-bezier(.45, 0, .55, 1)' }, boccone);
    };

    // Il campo successivo prende il fuoco dentro il tocco stesso: solo così su iPhone la tastiera resta aperta
    // (o si apre) passando da una domanda all'altra.
    const go = (n, scrivi = true) => {
        clearTimeout(attesa.current);
        flushSync(() => setStep(n));
        salto(n > step ? 1 : -1);
        const campo = scrivi && STEPS[n].input && STEPS[n].id !== 'titolo_professionale' && panels.current[n]?.querySelector('input');
        if (campo) campo.focus({ preventScroll: true });
        else document.activeElement?.blur?.();
    };

    const avanti = (e) => {
        e.preventDefault();
        if (!valido || uscita) return;
        if (step < LAST) return go(step + 1);
        if (calmo()) return onSave();
        // la sfera si apre fino a riempire lo schermo, poi si entra
        setUscita(true);
        attesa.current = setTimeout(onSave, 800);
    };

    const scrivo = (id) => (e) => {
        const campo = e.target;
        const prima = form[id] || '';
        set(id, campo.value);
        if (campo.value.length === prima.length + 1) {
            const i = campo.selectionStart ?? campo.value.length; // email e telefono non dicono dov'è il cursore
            lancia(campo.value.charAt(i - 1), puntaTesto(campo));
        }
    };

    const scegli = (chiave, v) => (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        set(chiave, v);
        lancia(v, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
        clearTimeout(attesa.current);
        attesa.current = setTimeout(() => go(step + 1, false), 850); // il tempo di vederla entrare nella sfera
    };

    const fermo = (e) => e.preventDefault(); // toccando i tasti in basso la tastiera non si chiude
    const raccolti = [form.titolo_professionale, form.numero_albo && `Albo ${form.numero_albo}`, form.email, form.telefono].filter(Boolean);
    const saluto = nomeProf(form) || `${titoloProf(form)} ${form.nome}`;

    return (
        <form onSubmit={avanti} noValidate className={`pf h-screen w-full font-sans ${step === 0 ? 'is-ciao' : ''} ${step === LAST ? 'is-fine' : ''} ${uscita ? 'is-uscita' : ''}`}>
            <Sfondo step={step} />

            <div className="pf-hero" aria-hidden="true">
                <div ref={palco} className="pf-palco">
                    <div ref={bolla} className="pf-bolla">
                        <div className="pf-sfera"><ShaderCanvas size={240} className="rounded-full" /></div>
                        <span key={`${step}-${dentro.testo || dentro.icona}`} className={`pf-dentro ${dentro.tipo || ''}`}>
                            {dentro.icona ? <Icona nome={dentro.icona} /> : dentro.testo}
                        </span>
                    </div>
                    <span className="pf-ombra" />
                    {step === LAST && <span className="pf-fatto"><Icona nome="spunta" /></span>}
                </div>
            </div>

            <div className="pf-stage">
                {STEPS.map((p, i) => (
                    <section key={p.id} ref={(el) => { panels.current[i] = el; }} className={`pf-panel ${i === step ? 'is-now' : i < step ? 'is-past' : 'is-next'}`}>
                        {p.id === 'fine' ? (
                            <h1 className="pf-q" id={`pf-${p.id}`} aria-label={`Piacere, ${saluto}`}>
                                <span className="pf-piacere"><Lettere testo="Piacere," /></span>
                                <Lettere testo={saluto} da={8} />
                            </h1>
                        ) : (
                            <h1 className="pf-q" id={`pf-${p.id}`} aria-label={p.q}><Lettere testo={p.q} /></h1>
                        )}
                        {p.hint && <p className="pf-hint">{p.hint}</p>}

                        {p.id === 'titolo' && (
                            <div className="pf-scelte due">
                                {TITOLI.map((t, n) => (
                                    <button key={t} type="button" className="pf-scelta" style={{ '--n': n }} aria-pressed={form.titolo === t} onClick={scegli('titolo', t)}>{t}</button>
                                ))}
                            </div>
                        )}

                        {p.input && (
                            <span className="pf-campo">
                                <input {...p.input} className="pf-input" name={p.id} aria-labelledby={`pf-${p.id}`} enterKeyHint="next" value={form[p.id]} onChange={scrivo(p.id)} />
                            </span>
                        )}

                        {p.id === 'titolo_professionale' && (
                            <div className="pf-scelte">
                                {QUALIFICHE.map((q, n) => (
                                    <button key={q} type="button" className="pf-scelta" style={{ '--n': n }} aria-pressed={form.titolo_professionale === q} onMouseDown={fermo} onClick={scegli('titolo_professionale', q)}>{q}</button>
                                ))}
                            </div>
                        )}

                        {p.id === 'fine' && raccolti.length > 0 && (
                            <ul className="pf-raccolti">
                                {raccolti.map((r, n) => <li key={n} style={{ '--n': n, '--da': n % 2 ? '110%' : '-110%' }}>{r}</li>)}
                            </ul>
                        )}
                    </section>
                ))}
            </div>

            <div className="pf-foot">
                <button type="button" className="pf-back" aria-label="Indietro" tabIndex={step ? 0 : -1} onMouseDown={fermo} onClick={() => go(step - 1)}><Freccia back /></button>
                <button type="submit" className={`pf-next ${largo ? 'is-largo' : ''}`} disabled={!valido} onMouseDown={fermo}
                    aria-label={largo ? undefined : vuoto ? 'Salta' : 'Avanti'}>
                    <svg className="pf-anello" viewBox="0 0 88 88" aria-hidden="true">
                        <circle cx="44" cy="44" r="41" />
                        <circle cx="44" cy="44" r="41" pathLength="1" style={{ strokeDashoffset: 1 - step / LAST }} />
                    </svg>
                    <span key={largo ? step : vuoto ? 'salta' : 'freccia'} className="pf-scritta">
                        {step === 0 ? <>Cominciamo <Freccia /></> : step === LAST ? <>Entra in URBIOS <Freccia /></> : vuoto ? 'Salta' : <Freccia />}
                    </span>
                </button>
            </div>
            {step === 0 && <p className="pf-privacy">Quello che scrivi resta nel tuo archivio. URBIOS non raccoglie email, telefono e nemmeno nome e cognome.</p>}

            <div ref={voli} className="pf-voli" aria-hidden="true">
                {step === LAST && Array.from({ length: 44 }, (_, i) => (
                    <span key={i} className="pf-coriandolo" style={{ left: `${(i * 23 + 3) % 100}%`, background: TINTE[i % 3], '--t': `${2.2 + (i % 5) * .35}s`, '--r': `${(i % 11) * .11}s`, '--x': `${((i % 7) - 3) * 18}px` }} />
                ))}
            </div>
        </form>
    );
};
