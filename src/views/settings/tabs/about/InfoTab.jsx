import React from 'react';
import { UrbiosLogo } from '../../../../brand/UrbiosLogo';


const TEAM = [
    { name: 'Nicola Falcioni', title: 'Dott.', role: 'Founder & Chief Executive Officer' },
    { name: 'Ilaria Berardi', title: 'Dott.ssa', role: 'Science Team' },
    { name: 'Nicole Bellanova', title: 'Dott.ssa', role: 'Science Team' },
    { name: 'Lorenzo Frattini', title: 'Dott.', role: 'Science Team' },
    { name: 'Riccardo Giardini', title: 'Dott.', role: 'Science Team' },
    { name: 'Silvia Planchenstainer', title: 'Dott.ssa', role: 'Science Team' },
];
const initials = (n) => n.split(' ').map((w) => w[0]).join('');

// stessa struttura e stessi testi della pagina "Chi siamo" del sito (site/chi-siamo.html): se cambia una, cambia l'altra
const Sigla = ({ name, big }) => (
    <span className="mx-auto grid place-items-center rounded-full font-semibold" style={{ width: big ? 64 : 40, height: big ? 64 : 40, fontSize: big ? 20 : 13, background: 'var(--ink)', color: '#fff' }}>{initials(name)}</span>
);
const Pilastro = ({ title, children }) => (
    <article className="panel !p-6 space-y-3 text-[14px] leading-relaxed">
        <h3 className="text-[20px] font-semibold leading-tight">{title}</h3>
        {children}
    </article>
);
const PARTI = [
    ['URB', 'Nasce a Urbino, culla del Rinascimento, dell\'Umanesimo e del pensiero critico, tra i laboratori e i corridoi dell\'Università.'],
    ['BIOS', 'Nel cuore del nome risiede la biologia, lo studio della vita stessa in tutte le sue sfumature.'],
    ['OS', 'Non una scelta estetica, ma una chiara definizione tecnica e funzionale: un vero e proprio ambiente operativo (Operating System), strutturato per lavorare con rigore e precisione.'],
];
const titolo = 'text-[44px] sm:text-[56px] font-bold leading-none tracking-[-0.04em]';

export const InfoTab = () => {
    const [capo, ...team] = TEAM;
    return (
        <div className="fade-enter max-w-2xl mx-auto py-6 md:py-10 text-center text-[color:var(--ink)]">
            <div className="flex justify-center"><UrbiosLogo size={72} /></div>
            <h1 className={`mt-5 ${titolo}`}>Chi siamo.</h1>
            <p className="mt-3 text-[16px] text-[color:var(--muted)]">Sei persone e un progetto nato all’Università di Urbino.</p>

            <div className="panel mt-8 !py-7">
                <Sigla name={capo.name} big />
                <h2 className="mt-3 text-[22px] font-semibold">{capo.title} {capo.name}</h2>
                <p className="text-[13.5px] text-[color:var(--muted)]">{capo.role}</p>
            </div>
            <div className="mt-3 grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
                {team.map((p) => (
                    <div key={p.name} className="panel !p-4">
                        <Sigla name={p.name} />
                        <p className="mt-2 text-[14px] font-semibold leading-tight">{p.title} {p.name}</p>
                        <p className="text-[12.5px] text-[color:var(--muted)]">{p.role}</p>
                    </div>
                ))}
            </div>

            <div className="panel mt-8 !py-8">
                <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-[color:var(--muted)]">Vincitore, miglior progetto</p>
                <h2 className="mt-2 text-[30px] font-semibold tracking-[-0.03em]">Impresa in Aula</h2>
                <p className="text-[13.5px] text-[color:var(--muted)]">Università degli Studi di Urbino «Carlo Bo»</p>
                <p className="mt-3 text-[14px]">Un grazie speciale va a Impresa in Aula, all’Università di Urbino e alla professoressa Chiarantini.</p>
                <a className="inline-block mt-4 text-[14px] font-semibold underline underline-offset-4" href="https://www.impresainaula.it/impresa-in-aula-uniurb-il-progetto-urbios-vincitore-della-fase-interna-del-secondo-semestre/" target="_blank" rel="noopener noreferrer">Leggi la notizia su Impresa in Aula</a>
            </div>

            <h1 className={`mt-14 ${titolo}`}>Libertà.<br />Cultura.</h1>
            <p className="mt-3 text-[16px] text-[color:var(--muted)]">La conoscenza non è una merce, è un bene comune. È da qui che parte URBIOS.</p>
            <div className="mt-7 space-y-3 text-left">
                <Pilastro title="Da dove nasce">
                <p>
                    URBIOS nasce da un’esigenza reale, vissuta in prima persona. Siamo studenti e, prima ancora, futuri professionisti. Durante il nostro percorso accademico ci siamo scontrati più volte con una difficoltà concreta, frustrante e diffusa: <b>la mancanza di strumenti accessibili, affidabili e immediatamente utilizzabili nella pratica quotidiana.</b>
                </p>
                <p>Troppo spesso la ricerca, lo studio e l’attività clinica non vengono rallentati dalla complessità biologica dei problemi, ma da barriere artificiali: l’assenza di mezzi adeguati, interfacce ostili e, soprattutto, software blindati da licenze proibitive ed ecosistemi chiusi.</p>

                </Pilastro>
                <Pilastro title="La cultura non può essere un lusso">
                <p>Studiare, formarsi e fare scienza non dovrebbe essere un privilegio di chi ha più risorse: l'università nasce per ridurre le disuguaglianze, non per amplificarle. Nessuno studente o giovane ricercatore dovrebbe vedere frenato il proprio talento da un abbonamento o da un paywall.</p>
                <p>La conoscenza non è una merce, è un bene comune: recintarla non protegge il lavoro, blocca il progresso. La cultura deve circolare libera e aperta a chiunque abbia la passione di mettersi in gioco.</p>

                </Pilastro>
                <Pilastro title="Un vuoto da colmare, non un mercato da conquistare">
                <p>URBIOS non nasce con un obiettivo commerciale e non è stato progettato per generare profitto. Non ci sono costi nascosti, abbonamenti ricorrenti, licenze proprietarie o versioni “premium” con funzioni bloccate.</p>
                <p>Allo stesso tempo, la nostra non è una crociata contro le realtà private: non vogliamo sostituirci ai software attualmente sul mercato, perché crediamo con convinzione che il buon lavoro debba sempre essere riconosciuto e remunerato.</p>
                <p>URBIOS nasce per colmare un vuoto etico e pratico: offrire un’ancora di lancio e uno strumento solido a chi, in una fase iniziale, durante gli anni di studio o in condizioni di risorse limitate, non può permettersi soluzioni a pagamento. La nostra ricompensa non è economica, ma culturale: la consapevolezza che uno strumento concepito tra i banchi universitari possa sostenere il percorso formativo e lavorativo di un collega, abbattendo ogni ostacolo economico all'apprendimento.</p>
</Pilastro>
            </div>

            <div className="mt-8 rounded-[32px] p-6 sm:p-9" style={{ background: 'var(--ink)', color: 'var(--surface)' }}>
                <p className="text-[56px] sm:text-[80px] font-extralight leading-none tracking-[0.06em]" aria-label="URBIOS">U<span style={{ opacity: 0.35 }}>RBIO</span>S</p>
                <p className="inline-block mt-5 rounded-full px-5 py-2 text-[14px] font-semibold tracking-[0.08em]" style={{ background: '#D8FD38', color: '#17181B' }}>US · Noi</p>
                <div className="mt-8 grid gap-3 text-left" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
                    {PARTI.map(([t, d]) => (
                        <div key={t} className="rounded-[20px] p-5" style={{ background: 'rgba(127,127,127,.2)' }}>
                            <b className="block text-[26px] font-light">{t}</b>
                            <p className="mt-2 text-[13.5px] leading-relaxed opacity-80">{d}</p>
                        </div>
                    ))}
                </div>
            </div>

            <h2 className="mt-10 text-[30px] font-semibold tracking-[-0.03em]">Perché «Noi».</h2>
            <div className="mt-4 space-y-3 text-left text-[14px] leading-relaxed">
                <p>Non è una coincidenza. URBIOS non è «mio» né «tuo»: è un’entità plurale e corale. È il <b>Noi</b> degli studenti che hanno rifiutato di arrendersi ai limiti imposti dai costi; è il <b>Noi</b> dei docenti che credono nella formazione libera; è il <b>Noi</b> dei professionisti che domani utilizzeranno questo strumento per fare la differenza sul territorio.</p>
                <p>È l'abbraccio di una comunità accademica e scientifica che sceglie di non lasciare indietro nessuno e di camminare insieme. È uno strumento che, per definizione, appartiene a chiunque decida di farlo proprio, di difenderlo, di migliorarlo e di farlo vivere.</p>
                <p className="font-semibold">Perché ciò che è patrimonio di tutti non potrà mai essere tolto a nessuno.</p>
            </div>

            <p className="mt-10 text-[12px] text-[color:var(--muted)] leading-relaxed">
                Versione 1 · © 2026 URBIOS Software · Tutti i diritti riservati.
            </p>
            <p className="mt-3 text-[11px] text-[color:var(--muted)] max-w-md mx-auto leading-relaxed">
                Figure degli esercizi: <em>free-exercise-db</em> (github.com/yuhonas/free-exercise-db), dataset di pubblico dominio (Unlicense).
            </p>
        </div>
    );
};
