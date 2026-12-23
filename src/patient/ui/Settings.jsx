import React, { useState } from 'react';
import { Head, Note, Icon } from './bits.jsx';
import { About } from './About.jsx';
import { daysTo } from './Tools.jsx';
import { arr, toolsOf } from './logic.js';
import { shareSummary } from './summaryPdf.js';
import { useRetro, setRetro } from '../aspetto.js';
import { RetroIcon } from './retro/icons.jsx';
import { UrbiosLogo } from '../../brand/UrbiosLogo.jsx';


export const Settings = ({ rt, onBack, onLock, onForget, onRefresh, onAct, onReconnect }) => {
    const st = rt.status(), tl = toolsOf(rt.log.get()), dv = daysTo(tl.visit), nn = arr(tl.notes).length, hasDiet = rt.docs.list().some((d) => d.kind === 'diet');
    const rows = [['visit', 'calendar', 'Prossimo controllo', dv === null ? 'Imposta la data' : dv < 0 ? 'Data passata' : dv === 0 ? 'Oggi' : dv === 1 ? 'Domani' : `Tra ${dv} giorni`], ...(hasDiet ? [['shop', 'cart', 'Lista della spesa', 'Dalla tua dieta']] : []), ['notes', 'note', 'Da dire al professionista', nn ? `${nn} appunt${nn === 1 ? 'o' : 'i'}` : 'Scrivi un promemoria']];
    const [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
    const send = async () => { if (busy) return; setBusy(true); setMsg(''); try { const r = await shareSummary(rt); if (r === 'saved') setMsg('PDF salvato nei file'); else if (r === 'shared') setMsg('Riassunto inviato'); } catch (e) { setMsg('Non sono riuscito a creare il PDF'); } setBusy(false); };
    const [sure, setSure] = useState(false), [about, setAbout] = useState(false), [spin, setSpin] = useState(false);
    const retro = useRetro(), I = retro ? RetroIcon : Icon;
    const refresh = async () => { setSpin(true); setMsg(''); await Promise.all([onRefresh(), new Promise((ok) => setTimeout(ok, 600))]); setSpin(false); if (rt.status().lastError) setMsg('Non riesco a collegarmi ora: riprova più tardi.'); };   // gira finché il controllo non è finito
    return (
        <div className="pt-prof">
            <Head title="Profilo" />
            <div className="pt-set" data-win="Pannello di controllo">
                <div className="pt-set-r"><I name="link" size={22} /><b>{st.linked ? 'Collegato' : 'Non collegato'}</b><i className={'pt-set-dot' + (st.linked ? '' : ' is-off')} aria-hidden="true" /></div>
                <button type="button" className={'pt-set-r' + (busy ? ' is-busy' : '')} onClick={send} disabled={busy}><I name="doc" size={22} /><b>Riassunto PDF</b><span className="pt-set-e"><Icon name="share" size={20} /></span></button>
                {onRefresh && <button type="button" className={'pt-set-r' + (spin ? ' is-spin' : '')} onClick={refresh}><I name="refresh" size={22} /><b>Aggiorna</b></button>}
                <button type="button" className="pt-set-r" onClick={onReconnect}><I name="qr" size={22} /><b>{st.linked ? 'Collega di nuovo' : 'Collega il professionista'}</b><span className="pt-set-e"><Icon name="chev" size={18} /></span></button>
                <button type="button" className="pt-set-r" aria-pressed={retro} onClick={() => setRetro(!retro)}><I name="eye" size={22} /><b>Aspetto retrò</b><span className="pt-set-e"><i className={'pt-switch' + (retro ? ' is-on' : '')} aria-hidden="true" /></span></button>
                <button type="button" className="pt-set-r" onClick={onLock}><I name="lock" size={22} /><b>Blocca</b></button>
                <button type="button" className="pt-set-r" onClick={() => setAbout(true)}>{retro ? <RetroIcon name="urbios" /> : <UrbiosLogo size={22} />}<b>URBIOS</b><span className="pt-set-e"><Icon name="chev" size={18} /></span></button>
            </div>
            {msg && <p className="pt-set-n">{msg}</p>}
            {st.consent && <p className="pt-set-n">Consenso dato il {new Date(st.consent.at).toLocaleDateString('it-IT')} (informativa {st.consent.version}).</p>}
            {!sure ? <button type="button" className="pt-set-del" onClick={() => setSure(true)}><I name="trash" size={22} /><b>Elimina tutto</b></button>
                : <div className="pt-set-del-c"><Note tone="bad">Operazione definitiva. Confermi?</Note><div className="pt-btns"><button type="button" className="pt-btn danger pt-set-yes" onClick={onForget}>Sì, elimina tutto</button><button type="button" className="pt-btn ghost" onClick={() => setSure(false)}>Annulla</button></div></div>}
            {about && <About onClose={() => setAbout(false)} />}
        </div>
    );
};
