import React, { useRef, useState } from 'react';
import { Icon } from './bits.jsx';
import { Pagina } from './Pagina.jsx';
import { getNome, setNome } from './nome.js';
import { leggiBackup, MAX_BACKUP } from '../backup.js';

const giorno = (t) => new Date(t).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' });
const del = (t) => (/^(8|11) /.test(giorno(t)) ? 'dell’' : 'del ') + giorno(t), dopo = (t) => (/^(8|11) /.test(giorno(t)) ? 'l’' : 'il ') + giorno(t);
const ERRORI = { ROVINATO: 'Questo file è rovinato. Prova con un altro.', PIU_NUOVO: 'Questo backup viene da un’app più nuova. Chiudi URBIOS, riaprilo e riprova.' };

// Dal foglio del telefono si sceglie «Salva su File»; dove il foglio non c'è, il file si scarica. → true se è andato
const salva = async (file) => {
    if (navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e?.name === 'AbortError') return false; }
    }
    const url = URL.createObjectURL(file), a = document.createElement('a');
    a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return true;
};

// Profilo → Info → Backup, e dalla Home quando è ora: si salva un file numerato, o se ne carica uno
export const Backup = ({ rt, onBack }) => {
    const [fase, setFase] = useState(null), [msg, setMsg] = useState(''), [fermo, setFermo] = useState(false), scegli = useRef(null);   // fase: null | { fatto } | { chiede } | { tornato }
    const ultimo = rt.backup.ultimo();
    const crea = async () => {
        if (fermo) return;
        setFermo(true); setMsg('');
        try {
            const b = rt.backup.prepara(getNome()), prima = ultimo?.n;   // si prepara dentro il tocco: il foglio si apre solo da lì
            if (await salva(new File([b.testo], b.nome, { type: 'application/json' }))) { await rt.backup.fatto(b); setFase({ fatto: b.n, prima }); }
        } catch { setMsg('Non sono riuscito a creare il file. Riprova.'); }
        setFermo(false);
    };
    const carica = async (b) => {
        setFermo(true);
        await rt.backup.carica(b);
        if (b.nome && !getNome()) setNome(b.nome);
        setFermo(false); setFase({ tornato: b.at });
    };
    const letto = async (e) => {
        const f = e.target.files?.[0]; e.target.value = '';
        if (!f) return;
        setMsg('');
        try {
            if (f.size > MAX_BACKUP) throw new Error('NON_BACKUP');
            const b = leggiBackup(await f.text()), c = rt.backup.confronta(b);
            if (c.vecchio || c.pieno) setFase({ chiede: b, ...c }); else await carica(b);
        } catch (x) { setMsg(ERRORI[x.message] || 'Questo non è un backup di URBIOS.'); }
    };
    if (fase?.fatto) return (
        <Pagina key="fatto" t="Fatto!" onBack={onBack}
            righe={[`Questo è il numero ${fase.fatto}.`, fase.prima ? `Il numero ${fase.prima}, se vuoi, ora lo puoi cancellare.` : 'Tienilo da parte: se cambi telefono, ritrovi tutto da qui.']}
            tasto={<button type="button" className="ag-cta" onClick={onBack}>Ho capito</button>} />
    );
    if (fase?.tornato) return (
        <Pagina key="tornato" t="Eccolo!" onBack={onBack}
            righe={[`Il diario è tornato com’era ${dopo(fase.tornato)}.`, ...(rt.scambio.stato().studio ? [] : ['Per scrivere al tuo professionista, chiedigli di rimandarti il piano.'])]}
            tasto={<button type="button" className="ag-cta" onClick={onBack}>Ho capito</button>} />
    );
    if (fase?.chiede) { const b = fase.chiede; return (
        <Pagina key="chiede" t={fase.vecchio ? 'È più vecchio!' : 'Carico questo?'} onBack={() => setFase(null)}
            righe={[`È il numero ${b.n}, ${del(b.at)}.${fase.vecchio ? ` L’ultimo che hai fatto è il ${fase.ultimo.n}, ${del(fase.ultimo.at)}.` : ''}`, ...(fase.pieno ? [`Quello che hai segnato dopo ${dopo(b.at)} sparisce da questo telefono.`] : [])]}
            tasto={<button type="button" className="ag-cta" disabled={fermo} onClick={() => setFase(null)}>No, lascia tutto così</button>}
            sotto={<button type="button" className="an-voce is-via" disabled={fermo} onClick={() => carica(b)}>Caricalo lo stesso</button>} />
    ); }
    return (
        <Pagina key="backup" t="Backup" onBack={onBack}
            righe={[ultimo ? `L’ultimo è il numero ${ultimo.n}, ${del(ultimo.at)}.` : 'Diario e piani in un file, da tenere sul telefono.', msg || 'Tocca «Salva» e poi «Salva su File».']}
            tasto={<button type="button" className="ag-cta" disabled={fermo} onClick={crea}><Icon name="share" size={24} />Salva</button>}
            sotto={<><button type="button" className="an-voce" disabled={fermo} onClick={() => scegli.current.click()}>Carica un backup</button>
                <input ref={scegli} type="file" accept=".json,application/json" hidden aria-label="File di backup" onChange={letto} /></>} />
    );
};
