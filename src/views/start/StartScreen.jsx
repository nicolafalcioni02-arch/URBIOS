import React, { useEffect, useRef, useState } from 'react';
import { ShaderCanvas } from '../../components/visuals/ShaderCanvas';
import { useArchive } from '../../storage/ArchiveProvider';
import { readFileAsText } from '../../storage/fileIO';
import { ALLOW_DEMO_ENTRY } from '../../config';
import { canInstall, install, howTo, isIos, ICONA } from '../../install';
import { InstallaIphone } from '../InstallaIphone';
import { SYNC_ON } from '../../storage/sync/useMacSync';
import { PHONE_SYNC } from '../../storage/sync/usePhoneSync';
import { ask } from '../../components/ui/ask';
import { CARTELLA, LAB } from '../../programma';

const errText = (e) =>
    ({
        WRONG_SECRET: 'Password o codice non corretti.',
        CORRUPTED: 'Il file è danneggiato o è stato modificato: non è possibile aprirlo.',
        NOT_URBIOS: 'Questo file non è un archivio URBIOS.',
        TOO_NEW: 'Il file è stato creato con una versione più recente di URBIOS.',
        NO_CRYPTO: 'Questo browser non permette la cifratura (apri URBIOS da un browser aggiornato).',
        NOT_ENCRYPTED: "L'archivio non è cifrato: non serve il codice di recupero.",
        MANCA: `Non trovo più la cartella ${CARTELLA}. Premi "Cerca un’altra cartella" e indica dov’è.`,
        VUOTA: 'In quella cartella non c’è un archivio URBIOS.',
        ALTRO_ARCHIVIO: 'Quella è già la cartella di un archivio. Per crearne un altro fai una cartella nuova.',
        PERMESSO: 'Senza il tuo consenso non posso usare la cartella.',
    }[e && (e.code && typeof e.code === 'string' ? e.code : e.message)] || 'Errore imprevisto: ' + ((e && e.message) || e));

const Card = ({ children }) => <div className="start-card rise">{children}</div>;

const Btn = ({ children, onClick, variant = 'dark', disabled, className = '' }) => (
    <button onClick={onClick} disabled={disabled} className={`${variant === 'dark' ? 'vw-next' : 'vw-back'} w-full disabled:opacity-50 disabled:pointer-events-none ${className}`} style={{ minWidth: 0 }}>
        {children}
    </button>
);

const Field = ({ label, ...props }) => (
    <label className="block mb-3">
        <span className="fld-label">{label}</span>
        <input {...props} className="fld" />
    </label>
);

export const StartScreen = () => {
    const a = useArchive();
    const fileInput = useRef(null);
    const [mode, setMode] = useState('home'); // home | new | secret | recover
    const [source, setSource] = useState(null); // { kind:'file', text, name } | { kind:'working' }
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [canvasSize, setCanvasSize] = useState(300);
    const heroRef = useRef(null);

    const [help, setHelp] = useState(false); // istruzioni a mano, quando il browser non apre la sua finestra

    // alla prima apertura si propone subito l'installazione; una volta risposto torna solo arrivando dalla pagina «Installa» del sito (#installa)
    const [proponi, setProponi] = useState(() => canInstall() && (!localStorage.getItem('urbios_installa_visto') || window.location.hash === '#installa'));
    const chiudiProposta = () => {
        localStorage.setItem('urbios_installa_visto', '1');
        setProponi(false);
        setHelp(false);
    };

    // chi ha già la cartella vede una schermata con un tasto solo; se il browser ha già il consenso si entra da soli
    const [tutte, setTutte] = useState(false);
    const autoFatto = useRef(false);
    useEffect(() => {
        if (autoFatto.current || !a.folderSupported || !a.hasFolder || a.status !== 'start') return;
        autoFatto.current = true;
        if (sessionStorage.getItem('urbios_uscito')) return;
        a.folderAllowed().then((ok) => {
            if (!ok) return;
            if (a.resumeInfo && a.resumeInfo.dirty) onResume();
            else onFolder(false);
        }).catch(() => {});
    }, []);

    // form
    const [encrypt, setEncrypt] = useState(true);
    const [pwd, setPwd] = useState('');
    const [pwd2, setPwd2] = useState('');
    const [vedi, setVedi] = useState(false); // «Mostra password»
    const [secret, setSecret] = useState('');
    const [code, setCode] = useState('');

    useEffect(() => {
        // la sfera sta sempre nello schermo, con spazio sotto per le azioni
        const resize = () => setCanvasSize(Math.round(Math.max(170, Math.min(window.innerWidth * 0.74, window.innerHeight * (window.innerWidth < 640 ? 0.29 : 0.36), 340))));
        resize();
        window.addEventListener('resize', resize);
        return () => window.removeEventListener('resize', resize);
    }, []);

    // la sfera segue appena il puntatore (solo con mouse: sul touch resta ferma)
    useEffect(() => {
        const el = heroRef.current;
        if (!el || !window.matchMedia('(pointer: fine)').matches) return undefined;
        const move = (e) => {
            el.style.setProperty('--px', ((e.clientX / window.innerWidth) * 2 - 1).toFixed(3));
            el.style.setProperty('--py', ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3));
        };
        window.addEventListener('pointermove', move);
        return () => window.removeEventListener('pointermove', move);
    }, []);

    // se la sessione è "bloccata" si va direttamente alla richiesta password
    useEffect(() => {
        if (a.status === 'locked') {
            setSource({ kind: 'working' });
            setMode('secret');
        }
    }, [a.status]);

    const go = (m) => {
        setMode(m);
        setError('');
        setPwd('');
        setPwd2('');
        setSecret('');
        setCode('');
    };

    const run = async (fn) => {
        setBusy(true);
        setError('');
        try {
            await fn();
        } catch (e) {
            if (!e || e.name !== 'AbortError') setError(errText(e)); // AbortError = finestra di scelta chiusa
        }
        setBusy(false);
    };

    // ---- azioni ----
    const onFile = (e) => {
        const file = e.target.files && e.target.files[0];
        e.target.value = '';
        if (!file) return;
        run(async () => {
            // su iPhone aprire un file sostituisce la copia di lavoro: ciò che non è partito andrebbe perso
            if (PHONE_SYNC && a.resumeInfo?.dirty && !(await ask('Su questo iPhone ci sono modifiche non ancora inviate al Mac. Se apri un file adesso le perdi: premi Annulla, poi «Continua da dove eri».', 'Apri lo stesso'))) return;
            const text = await readFileAsText(file);
            const res = await a.openFileText(text, file.name);
            if (res.ok && a.folderSupported) a.offerFolder();
            if (res.needsSecret) {
                setSource({ kind: 'file', text, name: file.name });
                go('secret');
            }
        });
    };

    const onFolder = (choose) =>
        run(async () => {
            const info = await a.readFromFolder(choose);
            const res = await a.openFromFolder(info);
            if (res.needsSecret) {
                setSource({ kind: 'folder', info, name: `La tua cartella ${CARTELLA}` });
                go('secret');
            }
        });

    const onResume = () =>
        run(async () => {
            const res = await a.resumeWorking();
            if (res.needsSecret) {
                setSource({ kind: 'working' });
                go('secret');
            }
        });

    const onCreate = (senzaCartella) => {
        if (encrypt) {
            if (pwd.length < 8) return setError('La password deve avere almeno 8 caratteri.');
            if (pwd !== pwd2) return setError('Le due password non coincidono.');
        }
        run(async () => {
            if (PHONE_SYNC && a.resumeInfo?.dirty && !(await ask('Su questo iPhone ci sono modifiche non ancora inviate al Mac. Se crei un archivio nuovo le perdi: torna indietro e premi «Continua da dove eri».', 'Crea lo stesso'))) return;
            const dir = a.folderSupported && senzaCartella !== true ? await a.pickEmptyFolder() : null; // prima di tutto: serve il clic
            await a.createArchive({ encrypt, password: pwd, dir });
        });
    };

    const onSecret = () =>
        run(async () => {
            if (!secret) throw new Error('WRONG_SECRET');
            if (source.kind === 'folder') await a.openFromFolder(source.info, secret);
            else if (source.kind === 'file') {
                await a.openFileText(source.text, source.name, secret);
                if (a.folderSupported) a.offerFolder();
            } else await a.resumeWorking(secret);
        });

    const onRecover = () => {
        if (pwd.length < 8) return setError('La nuova password deve avere almeno 8 caratteri.');
        if (pwd !== pwd2) return setError('Le due password non coincidono.');
        run(async () => {
            if (source.kind === 'folder') {
                await a.recoverFromText(source.info.testo || source.info.riserva, source.name, code, pwd);
                a.attachFolder(source.info.dir, source.info.mtime);
            } else if (source.kind === 'file') await a.recoverFromText(source.text, source.name, code, pwd);
            else await a.recoverWorking(code, pwd);
        });
    };

    // ---- viste ----
    const Err = () => (error ? <p className="text-[13px] mb-3" style={{ color: 'var(--ink)', fontWeight: 600 }}>{error}</p> : null);

    let body;
    if (mode === 'home') {
        const r = a.resumeInfo;
        const scelta = (icon, titolo, testo, onClick, cls = '') => (
            <button type="button" className={`st-carta ${cls}`} onClick={onClick} disabled={busy}>
                <i className={`ph ${icon}`} aria-hidden="true"></i>
                <span>
                    <b>{titolo}</b>
                    <small>{testo}</small>
                </span>
            </button>
        );
        body = (
            <div className="w-full">
                <input type="file" ref={fileInput} onChange={onFile} accept=".json,application/json" className="hidden" />
                {r && (
                    <button type="button" className="st-riprendi rise" onClick={onResume} disabled={busy}>
                        <span className="min-w-0 text-left">
                            <b>Continua da dove eri</b>
                            <span>
                                Ultima modifica {new Date(r.savedAt).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })}
                                {r.encrypted ? ', con password' : ''}
                                {r.dirty ? (PHONE_SYNC ? ', non ancora inviata al Mac' : ', non ancora salvata nel file') : ''}
                            </span>
                        </span>
                        <i className="ph-bold ph-arrow-right" aria-hidden="true"></i>
                    </button>
                )}
                <div className="st-due rise">
                    {scelta('ph-folder-open', 'Apri il mio archivio', LAB ? 'Ho già usato il Laboratorio' : 'Ho già usato URBIOS', () => (a.folderSupported ? onFolder(false) : fileInput.current.click()))}
                    {scelta('ph-plus-circle', 'Comincio da zero', r || a.hasFolder ? 'Un archivio nuovo' : 'È la prima volta', () => go('new'))}
                    {ALLOW_DEMO_ENTRY && scelta('ph-play-circle', 'Guardo la demo', LAB ? 'Dati finti' : 'Pazienti finti', a.enterDemo)}
                </div>
                <div className="st-altro">
                    {canInstall() && (
                        <button type="button" onClick={async () => { if (isIos()) setProponi(true); else if (!(await install())) setHelp(true); }}>
                            {isIos() ? 'Aggiungi alla Home' : 'Installa sul computer'}
                        </button>
                    )}
                    {location.protocol.startsWith('http') && (
                        <>
                            <a href={import.meta.env.DEV ? 'http://localhost:5300/' : '../'}>Vai al sito</a>
                            <a href={`${import.meta.env.DEV ? 'http://localhost:5300/' : '../'}tutorial.html#aiuto`} target="_blank" rel="noopener">Serve una mano?</a>
                        </>
                    )}
                    {a.folderSupported && a.hasFolder && <button type="button" onClick={() => onFolder(true)}>Cerca un’altra cartella</button>}
                    {a.folderSupported && <button type="button" onClick={() => fileInput.current.click()}>{LAB ? 'Avevo il Laboratorio dentro URBIOS' : 'Ho un file salvato altrove'}</button>}
                    {a.legacyFound && (
                        <button type="button" onClick={() => run(a.importLegacy)} disabled={busy}>
                            <i className="ph ph-clock-counter-clockwise" aria-hidden="true"></i> Recupera i dati della versione precedente
                        </button>
                    )}
                </div>
                {!a.folderSupported && window.innerWidth > 700 && !isIos() && (
                    <p className="st-aiuto">
                        <a href="https://www.google.com/chrome/" target="_blank" rel="noopener noreferrer" className="underline font-bold">Installa Chrome, è gratis e funziona alla grande!</a> Con Chrome URBIOS salva l’archivio da solo.
                    </p>
                )}
                {help && <p className="st-aiuto">{howTo()}</p>}
                <Err />
            </div>
        );
    } else if (mode === 'secret') {
        body = (
            <Card>
                <h3 className="text-lg font-bold mb-1 flex items-center gap-2">
                    <i className="ph-fill ph-lock-key"></i> Archivio protetto
                </h3>
                <p className="text-xs text-gray-500 mb-4">{source && source.kind === 'file' ? source.name : 'Inserisci la password per riprendere il lavoro.'}</p>
                <Field label="Password" type="password" value={secret} onChange={(e) => setSecret(e.target.value)} autoFocus autoComplete="current-password" onKeyDown={(e) => e.key === 'Enter' && onSecret()} />
                <Err />
                <Btn onClick={onSecret} disabled={busy}>
                    {busy ? 'Apertura…' : 'Apri'}
                </Btn>
                <button onClick={() => go('recover')} className="w-full text-xs text-gray-500 underline mt-3">
                    Ho dimenticato la password
                </button>
                {a.status !== 'locked' && (
                    <button onClick={() => go('home')} className="w-full text-xs text-gray-500 mt-2">
                        ← Indietro
                    </button>
                )}
            </Card>
        );
    } else if (mode === 'recover') {
        body = (
            <Card>
                <h3 className="text-lg font-bold mb-1">Recupero con codice</h3>
                <p className="text-xs text-gray-500 mb-4">Inserisci il codice di recupero ricevuto alla creazione dell'archivio e scegli una nuova password.</p>
                <Field label="Codice di recupero" value={code} onChange={(e) => setCode(e.target.value)} placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" autoComplete="off" autoCapitalize="characters" />
                <Field label="Nuova password (min. 8 caratteri)" type="password" value={pwd} onChange={(e) => setPwd(e.target.value)} autoComplete="new-password" />
                <Field label="Ripeti la nuova password" type="password" value={pwd2} onChange={(e) => setPwd2(e.target.value)} autoComplete="new-password" />
                <Err />
                <Btn onClick={onRecover} disabled={busy}>
                    {busy ? 'Recupero…' : 'Recupera e imposta password'}
                </Btn>
                <button onClick={() => go('secret')} className="w-full text-xs text-gray-500 mt-3">
                    ← Indietro
                </button>
            </Card>
        );
    }

    if (mode === 'new') {
        const conPassword = encrypt && a.cryptoAvailable;
        const cartella = a.folderSupported;
        return (
            <div className="start-wrap st-home st-new">
                <div className="st-testa">
                    <h1>Il tuo nuovo archivio</h1>
                </div>
                <div className={`st-passi ${cartella ? '' : 'solo'}`}>
                    <section className="st-passo">
                        <h2>{cartella && <span>1</span>} Proteggilo</h2>
                        <div className="st-interr" role="group" aria-label="Password">
                            <button type="button" aria-pressed={conPassword} disabled={!a.cryptoAvailable} onClick={() => setEncrypt(true)}>Con password</button>
                            <button type="button" aria-pressed={!conPassword} onClick={() => setEncrypt(false)}>Senza</button>
                        </div>
                        {conPassword ? (
                            <>
                                <Field label="Password, almeno 8 caratteri" type={vedi ? 'text' : 'password'} value={pwd} onChange={(e) => setPwd(e.target.value)} autoComplete="new-password" />
                                <Field label="Ripeti la password" type={vedi ? 'text' : 'password'} value={pwd2} onChange={(e) => setPwd2(e.target.value)} autoComplete="new-password" />
                                <label className="st-vedi"><input type="checkbox" checked={vedi} onChange={(e) => setVedi(e.target.checked)} /> Mostra password</label>
                                <p><b>Scelta consigliata:</b> nessun altro può leggere i tuoi dati. Se la dimentichi ti serve il codice di recupero.</p>
                            </>
                        ) : (
                            <p className="st-attento">Chiunque usi questo computer può aprire il file. Puoi mettere la password più avanti, dalle Impostazioni.</p>
                        )}
                    </section>
                    {cartella && (
                        <section className="st-passo">
                            <h2><span>2</span> Dagli una casa</h2>
                            <p>Premi il tasto qui sotto. Nella finestra che si apre:</p>
                            <ol>
                                <li><i className="ph ph-desktop" aria-hidden="true"></i><span>{SYNC_ON ? <>Vai su <b>iCloud Drive</b> (per lavorare anche da iPhone)</> : <>Vai sulla <b>Scrivania</b></>}</span></li>
                                <li><i className="ph ph-folder-plus" aria-hidden="true"></i><span>Premi <b>Nuova cartella</b> e chiamala <b>{CARTELLA}</b></span></li>
                                <li><i className="ph ph-check" aria-hidden="true"></i><span>Premi <b>Seleziona</b>, poi <b>Consenti</b></span></li>
                            </ol>
                            <p>Da lì in poi salva da solo, con una copia di riserva. {SYNC_ON ? 'URBIOS non li manda a nessuno: in iCloud Drive li copia Apple sui tuoi dispositivi.' : 'I file non escono dal computer.'}</p>
                        </section>
                    )}
                </div>
                <div className="st-fine">
                    <Err />
                    <button type="button" className="st-crea" onClick={() => onCreate()} disabled={busy}>
                        {busy ? 'Creazione…' : cartella ? 'Scegli la cartella e crea' : 'Crea il mio archivio'}
                    </button>
                    <div className="st-altro">
                        <button type="button" onClick={() => go('home')}>Indietro</button>
                        {cartella && <button type="button" onClick={() => onCreate(true)} disabled={busy}>La cartella non va? Crea senza, e salvi tu</button>}
                    </div>
                </div>
            </div>
        );
    }

    const small = mode !== 'home';
    if (mode === 'home' && a.folderSupported && a.hasFolder && !tutte) {
        const inSospeso = a.resumeInfo && a.resumeInfo.dirty;
        return (
            <div className="start-wrap st-home">
                <input type="file" ref={fileInput} onChange={onFile} accept=".json,application/json" className="hidden" />
                <div className="st-testa">
                    <div className="st-sfera">
                        <ShaderCanvas size={canvasSize} className="rounded-full" />
                        <span style={{ fontSize: canvasSize * 0.27 }} aria-hidden="true">Ciao</span>
                    </div>
                    <p>{LAB ? 'Il tuo Laboratorio è qui, su questo computer.' : 'Il tuo archivio è qui, su questo computer.'}</p>
                </div>
                <div className="st-fine">
                    <button type="button" className="st-crea st-entra" onClick={() => (inSospeso ? onResume() : onFolder(false))} disabled={busy} autoFocus>
                        {busy ? 'Apro…' : 'Entra'} <i className="ph ph-arrow-right" aria-hidden="true"></i>
                    </button>
                    <Err />
                    <div className="st-altro">
                        {error && <button type="button" onClick={() => onFolder(true)}>Cerca la cartella</button>}
                        <button type="button" onClick={() => setTutte(true)}>Un altro archivio</button>
                        <button type="button" onClick={a.enterDemo}>Demo</button>
                    </div>
                </div>
            </div>
        );
    }
    if (mode === 'home') {
        return (
            <div className="start-wrap st-home">
                <p className="st-marca">{LAB ? 'URBIOS Laboratorio' : 'URBIOS'}</p>
                <div className="st-testa">
                    <div className="st-sfera">
                        <ShaderCanvas size={canvasSize} className="rounded-full" />
                        <span style={{ fontSize: canvasSize * 0.27 }} aria-hidden="true">Ciao</span>
                    </div>
                    <p>{LAB ? 'Questo è il Laboratorio. Da dove partiamo?' : 'Da dove partiamo?'}</p>
                </div>
                {body}
                <p className="start-foot">I dati restano solo su questo dispositivo</p>
                {proponi && a.status !== 'locked' && isIos() && <InstallaIphone onClose={chiudiProposta} />}
                {proponi && a.status !== 'locked' && !isIos() && (
                    <div className="st-velo">
                        <div className="st-proposta rise" role="dialog" aria-modal="true" aria-labelledby="st-proposta-t">
                            <div className="st-testata">
                                <img src={ICONA} alt="" width="104" height="104" />
                                <h2 id="st-proposta-t">Il tuo {LAB ? 'laboratorio' : 'studio'}, a un {isIos() ? 'tocco' : 'clic'}.</h2>
                            </div>
                            <ul>
                                <li><i className="ph ph-cursor-click" aria-hidden="true"></i><span>{isIos() ? 'La sua icona nella schermata Home' : 'La sua icona nel Dock o nel menù Start'}</span></li>
                                <li><i className="ph ph-arrows-out" aria-hidden="true"></i><span>Tutto lo schermo, senza schede in mezzo</span></li>
                                <li><i className="ph ph-lightning" aria-hidden="true"></i><span>{isIos() ? 'Due tocchi, niente da scaricare' : 'Due clic, niente da scaricare'}</span></li>
                            </ul>
                            {help && <p className="st-aiuto">{howTo()}</p>}
                            <button type="button" className="st-si" onClick={async () => { if (help) chiudiProposta(); else if (await install()) chiudiProposta(); else setHelp(true); }}>
                                {help ? 'Ho capito' : LAB ? 'Installa il Laboratorio' : 'Installa URBIOS'}
                            </button>
                            <button type="button" className="st-no" onClick={chiudiProposta}>Continua nel browser</button>
                        </div>
                    </div>
                )}
            </div>
        );
    }
    return (
        <div className="start-wrap">
            {/* La sfera e' il centro della schermata: il saluto sta DENTRO, le azioni sotto. Nelle schermate con campi si rimpicciolisce. */}
            <div className="start-hero-box" style={{ height: small ? Math.round(canvasSize * 0.34) : canvasSize }}>
                <div ref={heroRef} className="start-hero" style={{ width: canvasSize, height: canvasSize, transform: `translate(calc(var(--px, 0) * 10px), calc(var(--py, 0) * 8px)) scale(${small ? 0.34 : 1})` }}>
                    <div className="start-float">
                        <ShaderCanvas size={canvasSize} className="rounded-full" />
                    </div>
                    <h1 className="start-hello" style={{ fontSize: canvasSize * 0.27, opacity: small ? 0 : 1 }}>
                        Hello
                    </h1>
                </div>
            </div>
            <p className="start-brand">U R B I O S</p>
            <div className="start-body">{body}</div>
            <p className="start-foot">I dati restano solo su questo dispositivo</p>
        </div>
    );
};
