import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { ShaderCanvas } from '../components/visuals/ShaderCanvas';
import { Lettere, Freccia, Sfondo } from './ProfileSetupPhone';
import './installaIphone.css';

// iPhone, primissima schermata: come mettere URBIOS sulla Home, un passaggio per volta. Va fatto PRIMA di creare
// l'archivio: l'app sulla Home ha una memoria sua e non vede quello che si è scritto in Safari.
// Percorso verificato su iOS 26; dove i tasti cambiano da un iPhone all'altro lo dice la riga sotto il titolo.
const Ico = ({ d }) => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const MENU = 'M4 7h16M4 12h16M4 17h10';
const RICARICA = 'M19 12a7 7 0 1 1-2-4.900M19 4v4h-4';
const CONDIVIDI = 'M12 15V4M8 7.500L12 3.500l4 4M7 11H5.500v9.500h13V11H17';
const SEGNALIBRO = 'M7 4h10v16l-5-4-5 4z';
const GIU = 'M6 9.500l6 6 6-6';
const PIU = 'M5 5h14v14H5zM12 8.500v7M8.500 12h7';
const COPIA = 'M9 8h10v12H9zM6 16H5V4h10v1';
const OCCHIALI = 'M6.500 10a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM17.500 10a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM9.500 12.500q2.500-2 5 0';
const STELLA = 'M12 4l2.400 5 5.600.7-4.100 3.800 1.100 5.500-5-2.800-5 2.800 1.100-5.500L4 9.700l5.600-.7z';
const LENTE = 'M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM15.500 15.500L20 20';
// la fila di tasti tondi del foglio di condivisione: l'ultimo apre il resto dell'elenco
const TONDI = [['Copia', COPIA], ['Aggiungi a Segnalibri', SEGNALIBRO], ['Elenco di lettura', OCCHIALI], ['Visualizza altro', GIU]];

const Riga = ({ icona, testo, mira, n }) => (
    <div className={`ig-riga ${mira ? 'is-mira' : ''}`} style={{ '--n': n }}><Ico d={icona} /><span>{testo}</span>{mira && <i className="ig-dito" />}</div>
);

const PASSI = [
    {
        q: 'Tocca il menù',
        hint: 'A sinistra dell’indirizzo. Su alcuni iPhone sono i tre puntini, a destra.',
        disegno: (
            <div className="ig-barra">
                <span className="ig-mira"><Ico d={MENU} /><i className="ig-dito" /></span>
                <span className="ig-indirizzo">urbios</span>
                <Ico d={RICARICA} />
            </div>
        ),
    },
    {
        q: 'Scegli Condividi',
        disegno: (
            <div className="ig-foglio">
                <Riga n={0} mira icona={CONDIVIDI} testo="Condividi" />
                <Riga n={1} icona={SEGNALIBRO} testo="Aggiungi a Segnalibri" />
                <Riga n={2} icona={RICARICA} testo="Ricarica" />
            </div>
        ),
    },
    {
        q: 'Tocca Visualizza altro',
        hint: 'La freccia in giù. Se non c’è, scorri l’elenco.',
        disegno: (
            <div className="ig-foglio ig-tondi">
                {TONDI.map(([t, d], n) => (
                    <span key={t} className={n === 3 ? 'is-mira' : ''} style={{ '--n': n }}><b><Ico d={d} /></b>{t}{n === 3 && <i className="ig-dito" />}</span>
                ))}
            </div>
        ),
    },
    {
        q: 'Aggiungi alla schermata Home',
        disegno: (
            <div className="ig-foglio">
                <Riga n={0} icona={STELLA} testo="Aggiungi ai preferiti" />
                <Riga n={1} icona={LENTE} testo="Trova nella pagina" />
                <Riga n={2} mira icona={PIU} testo="Aggiungi alla schermata Home" />
            </div>
        ),
    },
    {
        q: 'Premi Aggiungi',
        hint: 'Lascia acceso «Apri come app web».',
        disegno: (
            <div className="ig-foglio">
                <div className="ig-testa" style={{ '--n': 0 }}><b>Aggiungi a Home</b><span className="ig-mira">Aggiungi<i className="ig-dito" /></span></div>
                <div className="ig-riga" style={{ '--n': 1 }}><span>Apri come app web</span><em className="ig-interruttore" /></div>
            </div>
        ),
    },
];
const LAST = PASSI.length + 1;
const MEMO = ['Il menù accanto all’indirizzo', 'Condividi', 'Visualizza altro', 'Aggiungi alla schermata Home', 'Aggiungi'];

export const InstallaIphone = ({ onClose }) => {
    const [step, setStep] = useState(0);
    const stato = (i) => `pf-panel ${i === step ? 'is-now' : i < step ? 'is-past' : 'is-next'}`;
    const largo = step === 0 || step === LAST;

    return createPortal(
        <div className={`pf ig font-sans ${step === 0 ? 'is-ciao' : ''} ${largo ? 'is-icona' : ''}`} role="dialog" aria-modal="true" aria-label="Metti URBIOS sulla schermata Home">
            <Sfondo step={step} />

            <div className="pf-hero" aria-hidden="true">
                <div className="pf-palco">
                    <div className="pf-bolla">
                        <div className="pf-sfera"><ShaderCanvas size={240} className="rounded-full" /></div>
                        <span key={step} className="pf-dentro">
                            {step === 0 || step === LAST ? <img className="ig-icona" src="./icon-192.png" alt="" /> : step}
                        </span>
                    </div>
                    <span className="pf-ombra" />
                </div>
            </div>

            <div className="pf-stage">
                <section className={stato(0)}>
                    <h1 className="pf-q" aria-label="Prima, portami sulla Home"><Lettere testo="Prima, portami sulla Home" /></h1>
                    <p className="pf-hint">A tutto schermo si vede molto meglio. Cinque tocchi, niente da scaricare.</p>
                </section>
                {PASSI.map((p, i) => (
                    <section key={p.q} className={stato(i + 1)}>
                        <h1 className="pf-q" aria-label={p.q}><Lettere testo={p.q} /></h1>
                        {p.hint && <p className="pf-hint">{p.hint}</p>}
                        {p.disegno}
                    </section>
                ))}
                <section className={stato(LAST)}>
                    <h1 className="pf-q" aria-label="Adesso tocca a te"><Lettere testo="Adesso tocca a te" /></h1>
                    <ol className="ig-memo">
                        {MEMO.map((t, n) => <li key={t} style={{ '--n': n }}><b>{n + 1}</b>{t}</li>)}
                    </ol>
                    <p className="pf-hint">Poi apri l’icona e comincia da lì: quello che scrivi in Safari non passa all’app.</p>
                    <span className="ig-qui" aria-hidden="true"><Ico d="M12 4v15M6 13.500l6 6 6-6" /></span>
                </section>
            </div>

            <div className="pf-foot">
                <button type="button" className="pf-back" aria-label="Indietro" tabIndex={step ? 0 : -1} onClick={() => setStep(step - 1)}><Freccia back /></button>
                <button type="button" className={`pf-next ${largo ? 'is-largo' : ''}`} aria-label={largo ? undefined : 'Avanti'} onClick={() => (step === LAST ? onClose() : setStep(step + 1))}>
                    <svg className="pf-anello" viewBox="0 0 88 88" aria-hidden="true">
                        <circle cx="44" cy="44" r="41" />
                        <circle cx="44" cy="44" r="41" pathLength="1" style={{ strokeDashoffset: 1 - step / LAST }} />
                    </svg>
                    <span key={largo ? step : 'freccia'} className="pf-scritta">
                        {step === 0 ? <>Mostrami come <Freccia /></> : step === LAST ? 'Ho capito' : <Freccia />}
                    </span>
                </button>
            </div>
            {largo && <button type="button" className="ig-dopo" onClick={onClose}>Continua nel browser</button>}
        </div>,
        document.body,
    );
};
