import React, { useState } from 'react';
import { UrbiosLogo } from '../brand/UrbiosLogo';
import { TITOLI } from '../logic/titolo';
import { useCompact } from '../hooks/useCompact';
import { ProfileSetupPhone } from './ProfileSetupPhone';

// Primo accesso: compare finché il professionista ha ancora il nome predefinito.
// Salva in db.utente, gli stessi campi di Impostazioni → Profilo.
export const needsProfile = (db) => ['', 'Dottore'].includes((db?.utente?.nome || '').trim());

const FIELDS = [
    ['nome', 'Nome', { autoComplete: 'given-name', required: true }],
    ['cognome', 'Cognome', { autoComplete: 'family-name', required: true }],
    ['titolo_professionale', 'Qualifica', { placeholder: 'Es. Biologo nutrizionista' }],
    ['numero_albo', 'Numero iscrizione albo', {}],
    ['email', 'Email', { type: 'email', autoComplete: 'email' }],
    ['telefono', 'Telefono', { type: 'tel', autoComplete: 'tel' }],
];

export const ProfileSetup = ({ data, onUpdateDb }) => {
    const [form, setForm] = useState(() => {
        const u = data?.utente || {};
        const start = Object.fromEntries(FIELDS.map(([k]) => [k, u[k] || '']));
        return { ...start, nome: needsProfile(data) ? '' : start.nome, titolo: u.titolo || '' };
    });
    const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
    const ready = !needsProfile({ utente: form }) && form.cognome.trim();

    const phone = useCompact(639);

    const save = (e) => {
        e?.preventDefault();
        if (!ready) return;
        const clean = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]));
        onUpdateDb((prev) => ({ ...prev, utente: { ...(prev.utente || {}), ...clean } }));
    };

    if (phone) return <ProfileSetupPhone form={form} set={set} onSave={save} />;

    return (
        <div className="h-screen w-full bg-[var(--paper)] overflow-y-auto font-sans">
            <form onSubmit={save} className="w-full max-w-xl mx-auto px-4 sm:px-6 flex flex-col justify-center py-10" style={{ minHeight: '100%' }}>
                <span className="inline-flex items-center gap-2.5 text-[13px] font-semibold tracking-[0.32em] text-[color:var(--ink)] mb-8 rise"><UrbiosLogo size={26} />URBIOS</span>
                <h1 className="display text-[30px] sm:text-[40px] text-[color:var(--ink)] mb-3 rise">Presentati</h1>
                <p className="text-sm text-[color:var(--ink)] mb-7 rise">Appena puoi completa i tuoi dati in <strong>Impostazioni</strong>: così i compilatori automatici lavorano al meglio.</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rise">
                    {FIELDS.map(([k, label, props]) => (
                        <label key={k} className="block">
                            <span className="fld-label">{label}</span>
                            <input {...props} value={form[k]} onChange={(e) => set(k, e.target.value)} className="fld" />
                        </label>
                    ))}
                    <div className="col-span-full">
                        <span className="fld-label">Titolo</span>
                        <div className="flex gap-2 flex-wrap">
                            {TITOLI.map((t) => (
                                <button key={t} type="button" onClick={() => set('titolo', t)} className="vw-chip" aria-pressed={form.titolo === t} style={{ boxShadow: 'none', ...(form.titolo === t && { background: 'var(--ink)', color: 'var(--paper)', borderColor: 'var(--ink)' }) }}>{t}</button>
                            ))}
                        </div>
                    </div>
                </div>

                <button type="submit" disabled={!ready} className="mt-8 self-end h-11 px-7 rounded-full text-sm font-semibold bg-[var(--ink)] text-[color:var(--paper)] disabled:opacity-40 disabled:cursor-not-allowed">Continua</button>
                <p className="mt-10 text-center text-[11px] leading-relaxed text-[color:var(--muted)]">Ti ricordiamo che i dati che inserisci qui non usciranno in alcun modo dal tuo PC. Non raccogliamo email, numero di telefono e nemmeno nome e cognome.</p>
            </form>
        </div>
    );
};
