import { ask } from '../../components/ui/ask';
import { useState, useEffect, useRef } from 'react';
import { Button } from 'glisse';
import { WidgetDock } from '../../components/widgets/WidgetDock';
import { PatientHeader } from './parts/PatientHeader';
import { PatientTabContent } from './parts/PatientTabContent';
import { UrbiosAiModal } from '../../ai/UrbiosAiModal';
import { ImportVisits } from '../../ai/ImportVisits.jsx';
import { AiGuide } from '../../ai/AiGuide';
import { AiPage } from '../../ai/aiPage';
import { AiWarning } from '../../ai/AiWarning';
import { usePatientVisitActions } from './hooks/usePatientVisitActions';
import { PrintCenterProvider, usePrintCenter } from '../../components/reports/printCenter/PrintCenterProvider';
import { useCompact } from '../../hooks/useCompact';
import { MobileTabBar } from '../../components/mobile/MobileChrome';
import { hasDraftData } from '../newVisit/layout/VisitLog';
import { docsSummary } from '../../components/patient/info/documentsLogic';
import { PatientNav, PatientSummary, NavSlot, PlanHome } from '../../stile/PatientNav';
import { DietHome, TrainingHome, newDiet, newScheda } from '../../stile/PlanHome';
import { lookOf } from '../../looks/looks';
import { haDati } from '../../connect/scambio/letture';
import { daLeggere } from '../../connect/scambio/smista';

export const PatientDetail = ({ patient, onBack, onUpdateDb, db, readOnly = false, onOpenAgenda, onOpenChef, onOpenUpdates, initialView }) => {
    // un paziente senza visite parte dall'anagrafica, gli altri dallo storico
    const [view, setView] = useState(initialView || (patient?.visite?.length ? 'history' : 'info'));
    // lo stato è un dato del paziente (si cambia dall'Anagrafica)
    const status = patient?.status || 'Attivo';
    const [dietViewMode, setDietViewMode] = useState('menu');
    // Dieta e Training si modificano dentro Nuova visita: le tab aprono il percorso gia' sul piano giusto
    const [visitStart, setVisitStart] = useState(null);
    // visita su cui aprire la dieta (dallo Storico); null = la piu' recente
    const [visitStartId, setVisitStartId] = useState(null);
    // cambia solo quando un percorso comincia o finisce: nel frattempo Nuova visita resta com'e' anche se si guarda altro
    const [visitKey, setVisitKey] = useState(0);
    const [aiOpen, setAiOpen] = useState(false);
    const [aiPage, setAiPage] = useState(false);
    const [aiImport, setAiImport] = useState(false); // vecchie misure da file qualsiasi
    const [aiGuide, setAiGuide] = useState(false); // Nuovo: dove si usa l'AI
    const [aiAsk, setAiAsk] = useState(null); // avviso da accettare prima di aprire URBIOS AI
    const warned = (open) => setAiAsk(() => open);
    // "Importa vecchie misure" prima spiega cosa fa e poi avvisa, dentro la sua schermata
    const openImport = () => (nuovo ? warned(() => setAiImport(true)) : setAiImport(true));
    const [widgetsEditing, setWidgetsEditing] = useState(false);
    const [headTop, setHeadTop] = useState(72);
    const compact = useCompact(639);
    // su telefono Nuova visita e' un percorso a tutto schermo: "Scheda" riporta alla scheda da cui si era partiti
    const lastTab = useRef(view === 'visit' ? 'history' : view);
    const headRef = useRef(null);
    // aspetto "Nuovo": menu a sinistra con Riepilogo, al posto delle schede in alto
    const nuovo = lookOf(db) === 'nuovo' && !compact && !readOnly;
    const [summary, setSummary] = useState(() => !initialView && !!patient?.visite?.length);
    const [navSlot, setNavSlot] = useState(null);
    // sulle voci senza sottovoci non c'è il posto nel menu: serve comunque un valore, per sapere che l'aspetto è Nuovo
    const [noSlot] = useState(() => document.createElement('div'));
    const widgetsHidden = !!(db && db.widgets && db.widgets.hidePatient);
    const canWidgets = !readOnly; // i casi dimostrativi non toccano il db

    // le colonne dei widget partono sotto l'intestazione, qualunque altezza abbia
    useEffect(() => {
        const el = headRef.current;
        if (!el || typeof ResizeObserver === 'undefined') return undefined;
        const ro = new ResizeObserver(() => setHeadTop(el.offsetHeight + 8));
        ro.observe(el);
        setHeadTop(el.offsetHeight + 8);
        return () => ro.disconnect();
    }, []);
    const toggleHidden = () => {
        setWidgetsEditing(false);
        onUpdateDb((prev) => ({ ...prev, widgets: { ...(prev.widgets || {}), hidePatient: !(prev.widgets && prev.widgets.hidePatient) } }));
    };

    useEffect(() => {
        setDietViewMode('menu');
    }, [patient?.id]);

    // --- 1. CONFIGURAZIONI FORMULE ---
    // Protezione: se db.formule non esiste, usiamo un array vuoto per non far crashare tutto
    const formule = db?.formule || [];
    const formulePliche = formule.filter((f) => f.categoria === 'Densità Corporea');
    const formuleConv = formule.filter((f) => f.categoria === 'Conversione %FM' || f.titolo?.includes('Siri'));

    const [configA, setConfigA] = useState({
        densId: (formulePliche.find((f) => f.id === (patient?.sesso === 'F' ? 102 : 101)) || formulePliche[0])?.id,
        convId: formuleConv.find((f) => f.titolo?.includes('Siri'))?.id,
    });
    const [configB, setConfigB] = useState({
        densId: (formulePliche.find((f) => f.id === (patient?.sesso === 'F' ? 104 : 103)) || formulePliche[0])?.id,
        convId: formuleConv.find((f) => f.titolo?.includes('Siri'))?.id,
    });

    // --- 2. STATO INPUT VISITA ---
    const [visitDraft, setVisitDraft] = useState({
        peso: '',
        altezza: '',
        note: '',
        biva_rz: '',
        biva_xc: '',
        biva_angolo: '',
        note_biva: '',
        pl_pettorale: '',
        pl_tricipite: '',
        pl_bicipite: '',
        pl_sottoscap: '',
        pl_ascellare: '',
        pl_addome: '',
        pl_sovrailiaca: '',
        pl_coscia: '',
        pl_polpaccio: '',
        cm_collo: '',
        cm_torace: '',
        cm_vita_min: '',
        cm_fianchi_max: '',
        circ_braccio_sx: '',
        circ_braccio_dx: '',
        circ_avambr_sx: '',
        circ_avambr_dx: '',
        circ_polso_sx: '',
        circ_polso_dx: '',
        circ_coscia_sx: '',
        circ_coscia_dx: '',
        circ_polpaccio_sx: '',
        circ_polpaccio_dx: '',
        circ_caviglia_sx: '',
        circ_caviglia_dx: '',
        dm_omero: '',
        dm_femore: '',
        dm_polso: '',
        dm_biacrom: '',
        dm_biiliaco: '',
        dm_torace_trasv: '',
        len_seduto: '',
        len_span: '',
        len_braccio: '',
        len_avambr: '',
        len_coscia: '',
        len_gamba: '',
        pa_max: '',
        pa_min: '',
        hr: '',
        spo2: '',
        ore_sonno: '',
        qualita_sonno: '',
        stress: '',
        umore: '',
        energia: '',
        fame_emotiva: '',
        alvo: '',
        alvo_freq: '',
        gonfiore: '',
        diuresi: '',
        bg_glicemia: '',
        bg_insulina: '',
        bg_hba1c: '',
        bg_homair: '',
        bg_homabeta: '',
        bl_col_tot: '',
        bl_hdl: '',
        bl_ldl: '',
        bl_trig: '',
        bl_apob: '',
        bt_tsh: '',
        bt_ft3: '',
        bt_ft4: '',
        bt_t3: '',
        bt_t4: '',
        bt_anti_tpo: '',
        bt_anti_tg: '',
        br_crea: '',
        br_egfr: '',
        br_urea: '',
        br_urico: '',
        br_microalb: '',
        br_ph_urine: '',
        br_peso_spec: '',
        br_ast: '',
        br_alt: '',
        br_gamma_gt: '',
        br_bilirubina_totale: '',
        br_fosfatasi_alcalina: '',
        br_sodio: '',
        br_potassio: '',
        br_magnesio: '',
        br_calcio: '',
        br_cloro: '',
        br_fosforo: '',
        br_pcr: '',
        br_ves: '',
        br_omocisteina: '',
        br_sideremia_ferro: '',
        br_ferritina: '',
        br_transferrina: '',
        br_sat_transferrina: '',
        br_testosterone_tot: '',
        br_estradiolo_e2: '',
        br_progesterone: '',
        br_prolattina: '',
        br_lh_luteinizzante: '',
        br_fsh_follicolo: '',
        Anamnesi: '',
        Attivita_Fisica: '',
        Note_Rilevanti: '',
        Note_Benessere_Psico_Fisico: '',
        Note_Funzioni_Organiche: '',
        Note_Metabolismo_Cardio: '',
        valutazione_report: '',
        // visita lasciata in sospeso: si ritrova com'era
        ...patient?.bozza,
    });

    // la visita non ancora salvata sta in patient.bozza (fuori da `visite`), così non si perde
    useEffect(() => {
        if (readOnly) return;
        const bozza = hasDraftData(visitDraft) ? visitDraft : undefined;
        onUpdateDb((prev) => {
            const p = prev.pazienti.find((x) => x.id === patient.id);
            if (!p || (!bozza && !p.bozza) || JSON.stringify(bozza) === JSON.stringify(p.bozza)) return prev;
            return { ...prev, pazienti: prev.pazienti.map((x) => (x === p ? { ...x, bozza, bozzaAt: bozza ? new Date().toISOString() : undefined } : x)) };
        });
    }, [visitDraft]); // eslint-disable-line react-hooks/exhaustive-deps

    // nell'aspetto Nuovo "Dieta" e "Allenamento" partono dalla loro pagina iniziale
    const [home, setHome] = useState(null);
    const fromMenu = (id) => {
        if (id === 'diet' || id === 'Allenamento') { setSummary(false); return setHome(id); }
        return goTab(id);
    };
    const goTab = (id, visitId = null) => {
        // la schermata nuova comincia dall'alto, non a metà dove era rimasta la precedente
        requestAnimationFrame(() => document.querySelectorAll('.overflow-y-auto, .overflow-auto, .m-scroll').forEach((el) => { el.scrollTop = 0; }));
        setHome(null);
        setSummary(false);
        const plan = id === 'diet' ? 'dieta' : id === 'Allenamento' ? 'training' : null;
        if (plan && patient?.visite?.length) {
            setVisitStart(plan);
            setVisitStartId(visitId);
            setVisitKey((k) => k + 1);
            setView('visit');
        } else {
            if (id !== 'visit') lastTab.current = id;
            setView(id);
        }
    };

    // dal peso mandato dall'app: lo si porta nella nuova visita solo se il professionista lo chiede
    const usaPeso = async (kg) => {
        const gia = String(visitDraft.peso || '').trim();
        if (gia && gia !== String(kg) && !await ask(`Nella visita in corso c’è già il peso ${gia} kg. Sostituirlo con ${kg} kg?`)) return;
        updateDraft('peso', String(kg));
        setVisitStart(null);
        setVisitStartId(null);
        setVisitKey((k) => k + 1);
        goTab('visit');
    };

    // da URBIOS AI: dieta o scheda nuova, col riquadro già aperto
    const aiNew = (id) => {
        if (id === 'diet') goTab('diet', newDiet(patient, onUpdateDb));
        else { newScheda(patient, onUpdateDb); goTab('Allenamento'); }
        setAiPage(true);
    };

    // diritto alla cancellazione: via la scheda e i suoi appuntamenti
    const eliminaPaziente = async () => {
        const nome = `${patient.nome} ${patient.cognome}`;
        const visite = (patient.visite || []).length;
        const fatture = (patient.fatture || []).length;
        const conserva = fatture ? ` Ci sono ${fatture} fatture, che per legge vanno conservate: stampale prima.` : '';
        if (!await ask(`Eliminare ${nome} dall’archivio? Se ne vanno anche ${visite === 1 ? '1 visita' : `${visite} visite`}, diete, schede e documenti. Non si può annullare.${conserva}`)) return;
        onBack();
        onUpdateDb((prev) => ({ ...prev, pazienti: prev.pazienti.filter((p) => p.id !== patient.id), agenda: (prev.agenda || []).filter((a) => a.pid !== patient.id) }));
    };

    const { updateDraft, updateDraftMany, updatePatientInfo, updatePatientMany, handleFinalizeVisit } = usePatientVisitActions({
        configA,
        configB,
        db,
        onUpdateDb,
        patient,
        setView,
        setVisitDraft,
        visitDraft,
    });

    return (
        <PrintCenterProvider patient={patient} db={db} onUpdateDb={onUpdateDb} readOnly={readOnly}>
        <div className={`h-full flex ${nuovo ? '' : 'flex-col'} bg-[var(--paper)] relative z-20`}>
            {nuovo && (
                <PatientNav
                    patient={patient}
                    onBack={onBack}
                    setSlot={setNavSlot}
                    onAi={() => (view === 'history' && !home && !summary ? openImport() : warned(() => (home && !summary ? aiNew(home) : (['diet', 'Allenamento'].includes(view) || (view === 'visit' && visitStart)) && !home && !summary ? setAiPage(true) : setAiGuide(true))))}
                    aiOn={aiPage}
                    bare={summary || !!home}
                    active={summary ? 'summary' : home ? home : view === 'visit' && visitStart ? (visitStart === 'dieta' ? 'diet' : 'Allenamento') : view}
                    onPick={(id) => {
                        if (id === 'summary') { setHome(null); return setSummary(true); }
                        // "Visita" dopo Dieta o Allenamento riparte dalla scelta del tipo
                        if (id === 'visit' && visitStart) { setVisitStart(null); setVisitStartId(null); setVisitKey((k) => k + 1); }
                        return fromMenu(id);
                    }}
                />
            )}
            <AiPage.Provider value={nuovo ? [aiPage, (v) => (v === true ? warned(() => setAiPage(true)) : setAiPage(v))] : null}>
            <NavSlot.Provider value={nuovo ? navSlot || noSlot : null}>
            <PlanHome.Provider value={nuovo && visitStart ? () => fromMenu(visitStart === 'dieta' ? 'diet' : 'Allenamento') : null}>
            <div className={nuovo ? 'pn-main flex-1 min-w-0 h-full flex flex-col relative' : 'contents'}>
            {/* HEADER */}
            <div ref={headRef}>
                <PatientHeader
                    onBack={onBack}
                    patient={patient}
                    setView={goTab}
                    status={status}
                    view={view}
                    readOnly={readOnly}
                    widgets={canWidgets ? { editing: widgetsEditing, hidden: widgetsHidden, toggleEdit: () => setWidgetsEditing((v) => !v), toggleHidden } : null}
                    printButton={<PrintButton compact={compact} />}
                    compact={compact}
                    onCloseVisit={() => setView(patient?.visite?.length ? lastTab.current : 'info')}
                />
            </div>
            {canWidgets && <WidgetDock db={db} onUpdateDb={onUpdateDb} mode="patient" top={headTop} hidden={widgetsHidden} editing={widgetsEditing} onEditingChange={setWidgetsEditing} onOpenAgenda={onOpenAgenda} />}

            {nuovo && summary && (
                <div className="flex-1 overflow-y-auto p-6"><PatientSummary patient={patient} onPick={fromMenu} /></div>
            )}
            {nuovo && home && !summary && (
                <div className="flex-1 overflow-y-auto p-6 nv-home">
                    {home === 'diet'
                        ? <DietHome patient={patient} onUpdateDb={onUpdateDb} onOpen={(visitId) => goTab('diet', visitId)} />
                        : <TrainingHome patient={patient} onUpdateDb={onUpdateDb} onOpen={() => goTab('Allenamento')} />}
                </div>
            )}
            <div className={nuovo && (summary || home) ? 'hidden' : 'contents'}>
            <PatientTabContent
                configA={configA}
                configB={configB}
                db={db}
                readOnly={readOnly}
                onUsaPeso={readOnly ? undefined : usaPeso}
                onOpenUpdates={readOnly ? undefined : onOpenUpdates}
                dietViewMode={dietViewMode}
                onAi={readOnly ? null : () => setAiOpen(true)}
                onImport={readOnly ? null : openImport}
                onNewVisit={readOnly ? undefined : () => goTab('visit')}
                handleFinalizeVisit={handleFinalizeVisit}
                updateDraftMany={updateDraftMany}
                visitStart={visitStart}
                visitStartId={visitStartId}
                onDone={() => {
                    setVisitStart(null);
                    setVisitKey((k) => k + 1);
                    setView('history');
                }}
                visitKey={visitKey}
                onUpdateDb={onUpdateDb}
                onOpenDiet={(visitId) => goTab('diet', visitId)}
                onOpenTraining={(schedaId) => {
                    onUpdateDb((prev) => ({ ...prev, pazienti: prev.pazienti.map((p) => (p.id === patient.id ? { ...p, allenamento: { ...(p.allenamento || {}), attiva: schedaId } } : p)) }));
                    goTab('Allenamento');
                }}
                onOpenChef={onOpenChef}
                patient={patient}
                setConfigA={setConfigA}
                setConfigB={setConfigB}
                setDietViewMode={setDietViewMode}
                updateDraft={updateDraft}
                updatePatientInfo={updatePatientInfo}
                onElimina={readOnly ? undefined : eliminaPaziente}
                view={view}
                visitDraft={visitDraft}
                widgetsPad={canWidgets && !widgetsHidden}
            />
            </div>

            {/* durante una visita o un piano la barra si toglie (orizzontale.css): lì ci sono «indietro» e «Avanti» */}
            {compact && (
                <MobileTabBar
                    active={view}
                    onSelect={(id) => (id === 'back' ? onBack() : goTab(id))}
                    items={[
                        // per tornare all'elenco col pollice, senza arrivare in cima
                        { id: 'back', label: 'Pazienti', icon: 'ph-caret-left' },
                        { id: 'info', label: 'Anagrafica', icon: 'ph-user', dot: !readOnly && !docsSummary(patient).completo },
                        { id: 'visit', label: 'Nuova visita', icon: 'ph-plus', primary: true },
                        { id: 'history', label: 'Storico', icon: 'ph-clock-counter-clockwise' },
                        ...(!readOnly || haDati(patient.dallApp) ? [{ id: 'app', label: 'Dall’app', icon: 'ph-device-mobile', dot: !readOnly && daLeggere(patient) ? 'var(--accent)' : false }] : []),
                    ]}
                />
            )}

            {aiAsk && <AiWarning onClose={() => setAiAsk(null)} onAccept={() => { setAiAsk(null); aiAsk(); }} />}

            {aiGuide && (
                <AiGuide
                    onClose={() => setAiGuide(false)}
                    rows={[
                        ['Importa vecchie misure', 'Da file qualsiasi: l\'AI le riordina nello storico', 'Importa', () => setAiImport(nuovo ? true : 'avvisato')],
                        ['Compila la visita', 'Intervista e misure: l\'AI compila la scheda', 'Inizia', () => setAiOpen('avvisato')],
                        ['Nuova dieta', 'Menù fatto con l\'AI', 'Inizia', () => aiNew('diet')],
                        ['Nuova scheda di allenamento', 'Scheda fatta con l\'AI', 'Inizia', () => aiNew('Allenamento')],
                    ]}
                />
            )}

            {aiImport && <ImportVisits avvisato={aiImport === 'avvisato'} patient={patient} onUpdateDb={onUpdateDb} onClose={() => setAiImport(false)} onDone={() => { setAiImport(false); goTab('history'); }} />}

            {aiOpen && (
                <UrbiosAiModal
                    avvisato={aiOpen === 'avvisato'}
                    patient={patient}
                    visitDraft={visitDraft}
                    db={db}
                    onClose={() => setAiOpen(false)}
                    onApplyPatient={updatePatientMany}
                    onApplyDraft={updateDraftMany}
                    onGoVisit={() => setView('visit')}
                    onGoTraining={() => goTab('Allenamento')}
                    onGoDiet={() => goTab('diet')}
                />
            )}
        </div>
            </PlanHome.Provider>
            </NavSlot.Provider>
            </AiPage.Provider>
        </div>
        </PrintCenterProvider>
    );
};

// tasto stampante nella barra in alto: apre il Centro stampa
const PrintButton = ({ compact = false }) => {
    const pc = usePrintCenter();
    if (!pc) return null;
    if (compact)
        return (
            <Button className="m-gbtn" onClick={() => pc.open()} aria-label="Centro stampa" icon={<i className="ph ph-printer"></i>} />
        );
    return (
        <button className="vw-chip !px-0 w-10 !h-10 justify-center flex-none" onClick={() => pc.open()} title="Centro stampa: tutti i documenti del paziente, pronti da stampare o inviare" aria-label="Centro stampa">
            <i className="ph ph-printer"></i>
        </button>
    );
};
