import React from 'react';
import { CollapsibleSection, Card } from '../../../components/ui/Card';
import { InputGroup, BilateralInput } from '../../../components/ui/InputGroup';
import { CustomMeasures } from './CustomMeasures';

export const AnthropometrySection = ({ activeSection, sectionRefs, setActiveSection, updateDraft, visitDraft, prima = () => null }) => {
    return (
        <div ref={(el) => (sectionRefs.current['antropometria'] = el)} className="scroll-mt-40">
            <CollapsibleSection
                title="Antropometria"
                isOpen={activeSection === 'antropometria'}
                onToggle={() => setActiveSection(activeSection === 'antropometria' ? null : 'antropometria')}
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                    <Card gruppo="Tronco" title="Ponderale & Tronco" icon="ph-scales">
                        <div className="grid grid-cols-2 gap-4 mb-4">
                            <InputGroup label="Peso" placeholder="0,0" unit="kg" name="peso" prima={prima('peso')} value={visitDraft.peso} onChange={updateDraft} />
                            <InputGroup label="Altezza" placeholder="0" unit="cm" name="altezza" prima={prima('altezza')} value={visitDraft.altezza} onChange={updateDraft} />
                        </div>
                        <div className="pt-2 border-t border-gray-100 grid grid-cols-2 gap-3">
                            <InputGroup label="Collo" unit="cm" name="cm_collo" prima={prima('cm_collo')} value={visitDraft.cm_collo} onChange={updateDraft} />
                            <InputGroup label="Torace" unit="cm" name="cm_torace" prima={prima('cm_torace')} value={visitDraft.cm_torace} onChange={updateDraft} />
                            <InputGroup label="Vita" unit="cm" name="cm_vita_min" prima={prima('cm_vita_min')} value={visitDraft.cm_vita_min} onChange={updateDraft} />
                            <InputGroup label="Fianchi" unit="cm" name="cm_fianchi_max" prima={prima('cm_fianchi_max')} value={visitDraft.cm_fianchi_max} onChange={updateDraft} />
                        </div>
                    </Card>
                    <Card gruppo="Diametri" title="Diametri Ossei (cm)" icon="ph-bone">
                        <div className="grid grid-cols-2 gap-3">
                            <InputGroup label="Omero" unit="cm" name="dm_omero" prima={prima('dm_omero')} value={visitDraft.dm_omero} onChange={updateDraft} />
                            <InputGroup label="Femore" unit="cm" name="dm_femore" prima={prima('dm_femore')} value={visitDraft.dm_femore} onChange={updateDraft} />
                            <InputGroup label="Polso" unit="cm" name="dm_polso" prima={prima('dm_polso')} value={visitDraft.dm_polso} onChange={updateDraft} />
                            <InputGroup label="Biacromiale" unit="cm" name="dm_biacrom" prima={prima('dm_biacrom')} value={visitDraft.dm_biacrom} onChange={updateDraft} />
                            <InputGroup label="Bi-Iliaco" unit="cm" name="dm_biiliaco" prima={prima('dm_biiliaco')} value={visitDraft.dm_biiliaco} onChange={updateDraft} />
                            <InputGroup label="Trasv. Torace" unit="cm" name="dm_torace_trasv" prima={prima('dm_torace_trasv')} value={visitDraft.dm_torace_trasv} onChange={updateDraft} />
                        </div>
                    </Card>
                    <Card gruppo="Lunghezze" title="Lunghezze Segmentali" icon="ph-ruler">
                        <div className="grid grid-cols-2 gap-3">
                            <InputGroup label="Alt. seduto" unit="cm" name="len_seduto" prima={prima('len_seduto')} value={visitDraft.len_seduto} onChange={updateDraft} />
                            <InputGroup label="Arm span" unit="cm" name="len_span" prima={prima('len_span')} value={visitDraft.len_span} onChange={updateDraft} />
                            <InputGroup label="Braccio" unit="cm" name="len_braccio" prima={prima('len_braccio')} value={visitDraft.len_braccio} onChange={updateDraft} />
                            <InputGroup label="Avambraccio" unit="cm" name="len_avambr" prima={prima('len_avambr')} value={visitDraft.len_avambr} onChange={updateDraft} />
                            <InputGroup label="Coscia" unit="cm" name="len_coscia" prima={prima('len_coscia')} value={visitDraft.len_coscia} onChange={updateDraft} />
                            <InputGroup label="Gamba" unit="cm" name="len_gamba" prima={prima('len_gamba')} value={visitDraft.len_gamba} onChange={updateDraft} />
                        </div>
                    </Card>
                    <Card gruppo="Arti" title="Arti Bilaterali (Circonferenze)" icon="ph-arrows-left-right">
                        <div className="bil-head" aria-hidden="true">
                            <span></span>
                            <span>Sx</span>
                            <span>Dx</span>
                        </div>
                        {/* seconda intestazione: serve solo al telefono coricato, dove le righe vanno su due colonne */}
                        <div className="bil-head bil-head-2" aria-hidden="true">
                            <span></span>
                            <span>Sx</span>
                            <span>Dx</span>
                        </div>
                        <div className="space-y-1.5">
                            <BilateralInput label="Braccio" name="circ_braccio" prima={[prima('circ_braccio_sx') ?? prima('circ_braccio'), prima('circ_braccio_dx')]} values={visitDraft} onChange={updateDraft} />
                            <BilateralInput label="Avambraccio" name="circ_avambr" prima={[prima('circ_avambr_sx') ?? prima('circ_avambr'), prima('circ_avambr_dx')]} values={visitDraft} onChange={updateDraft} />
                            <BilateralInput label="Polso" name="circ_polso" prima={[prima('circ_polso_sx') ?? prima('circ_polso'), prima('circ_polso_dx')]} values={visitDraft} onChange={updateDraft} />
                            <BilateralInput label="Coscia" name="circ_coscia" prima={[prima('circ_coscia_sx') ?? prima('circ_coscia'), prima('circ_coscia_dx')]} values={visitDraft} onChange={updateDraft} />
                            <BilateralInput label="Polpaccio" name="circ_polpaccio" prima={[prima('circ_polpaccio_sx') ?? prima('circ_polpaccio'), prima('circ_polpaccio_dx')]} values={visitDraft} onChange={updateDraft} />
                            <BilateralInput label="Caviglia" name="circ_caviglia" prima={[prima('circ_caviglia_sx') ?? prima('circ_caviglia'), prima('circ_caviglia_dx')]} values={visitDraft} onChange={updateDraft} />
                        </div>
                    </Card>
                    <CustomMeasures gruppo="Altre" value={visitDraft.misure_extra} onChange={(v) => updateDraft('misure_extra', v)} />
                </div>
            </CollapsibleSection>
        </div>
    );
};
