import React from 'react';
import { CollapsibleSection, Card } from '../../../components/ui/Card';
import { InputGroup, BilateralInput } from '../../../components/ui/InputGroup';
import { CustomMeasures } from './CustomMeasures';

export const AnthropometrySection = ({ activeSection, sectionRefs, setActiveSection, updateDraft, visitDraft }) => {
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
                            <InputGroup label="Peso" placeholder="0.0" unit="kg" name="peso" value={visitDraft.peso} onChange={updateDraft} />
                            <InputGroup label="Altezza" placeholder="0" unit="cm" name="altezza" value={visitDraft.altezza} onChange={updateDraft} />
                        </div>
                        <div className="pt-2 border-t border-gray-100 grid grid-cols-2 gap-3">
                            <InputGroup label="Collo" unit="cm" name="cm_collo" value={visitDraft.cm_collo} onChange={updateDraft} />
                            <InputGroup label="Torace" unit="cm" name="cm_torace" value={visitDraft.cm_torace} onChange={updateDraft} />
                            <InputGroup label="Vita (Min)" unit="cm" name="cm_vita_min" value={visitDraft.cm_vita_min} onChange={updateDraft} />
                            <InputGroup label="Fianchi (Max)" unit="cm" name="cm_fianchi_max" value={visitDraft.cm_fianchi_max} onChange={updateDraft} />
                        </div>
                    </Card>
                    <Card gruppo="Diametri" title="Diametri Ossei (mm)" icon="ph-bone">
                        <div className="grid grid-cols-2 gap-3">
                            <InputGroup label="Omero" unit="mm" name="dm_omero" value={visitDraft.dm_omero} onChange={updateDraft} />
                            <InputGroup label="Femore" unit="mm" name="dm_femore" value={visitDraft.dm_femore} onChange={updateDraft} />
                            <InputGroup label="Polso" unit="mm" name="dm_polso" value={visitDraft.dm_polso} onChange={updateDraft} />
                            <InputGroup label="Biacromiale" unit="mm" name="dm_biacrom" value={visitDraft.dm_biacrom} onChange={updateDraft} />
                            <InputGroup label="Bi-Iliaco" unit="mm" name="dm_biiliaco" value={visitDraft.dm_biiliaco} onChange={updateDraft} />
                            <InputGroup label="Trasv. Torace" unit="mm" name="dm_torace_trasv" value={visitDraft.dm_torace_trasv} onChange={updateDraft} />
                        </div>
                    </Card>
                    <Card gruppo="Lunghezze" title="Lunghezze Segmentali" icon="ph-ruler">
                        <div className="grid grid-cols-2 gap-3">
                            <InputGroup label="Alt. seduto" unit="cm" name="len_seduto" value={visitDraft.len_seduto} onChange={updateDraft} />
                            <InputGroup label="Arm span" unit="cm" name="len_span" value={visitDraft.len_span} onChange={updateDraft} />
                            <InputGroup label="Braccio" unit="cm" name="len_braccio" value={visitDraft.len_braccio} onChange={updateDraft} />
                            <InputGroup label="Avambraccio" unit="cm" name="len_avambr" value={visitDraft.len_avambr} onChange={updateDraft} />
                            <InputGroup label="Coscia" unit="cm" name="len_coscia" value={visitDraft.len_coscia} onChange={updateDraft} />
                            <InputGroup label="Gamba" unit="cm" name="len_gamba" value={visitDraft.len_gamba} onChange={updateDraft} />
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
                            <BilateralInput label="Braccio" name="circ_braccio" values={visitDraft} onChange={updateDraft} />
                            <BilateralInput label="Avambraccio" name="circ_avambr" values={visitDraft} onChange={updateDraft} />
                            <BilateralInput label="Polso" name="circ_polso" values={visitDraft} onChange={updateDraft} />
                            <BilateralInput label="Coscia" name="circ_coscia" values={visitDraft} onChange={updateDraft} />
                            <BilateralInput label="Polpaccio" name="circ_polpaccio" values={visitDraft} onChange={updateDraft} />
                            <BilateralInput label="Caviglia" name="circ_caviglia" values={visitDraft} onChange={updateDraft} />
                        </div>
                    </Card>
                    <CustomMeasures gruppo="Altre" value={visitDraft.misure_extra} onChange={(v) => updateDraft('misure_extra', v)} />
                </div>
            </CollapsibleSection>
        </div>
    );
};
