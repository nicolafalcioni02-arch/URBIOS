import React from 'react';
import { CollapsibleSection, GruppoContext } from '../../../../components/ui/Card';
import { BloodAndInfectionPanels } from './panels/BloodAndInfectionPanels';
import { HormonalAndInflammatoryPanels } from './panels/HormonalAndInflammatoryPanels';
import { MetabolicPanels } from './panels/MetabolicPanels';
import { NutritionalPanels } from './panels/NutritionalPanels';
import { OrganFunctionPanels } from './panels/OrganFunctionPanels';
import { SpecialistPanels } from './panels/SpecialistPanels';

export const BloodTestsSection = ({ activeSection, renderBloodInput, sectionRefs, setActiveSection, showPregnancy }) => {
    return (
        <div ref={(el) => (sectionRefs.current['ematochimico'] = el)}>
            <CollapsibleSection
                title="Profilo Ematochimico"
                isOpen={activeSection === 'ematochimico'}
                onToggle={() => setActiveSection(activeSection === 'ematochimico' ? null : 'ematochimico')}
            >
                {/* Mantieni la TUA griglia originale */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 mb-8 items-start">
                    {/* Pannello Glucidico */}
                    <GruppoContext.Provider value="Metabolico">
                        <MetabolicPanels renderBloodInput={renderBloodInput} />
                    </GruppoContext.Provider>

                    {/* Pannello Renale */}
                    <GruppoContext.Provider value="Organi">
                        <OrganFunctionPanels renderBloodInput={renderBloodInput} />
                    </GruppoContext.Provider>

                    {/* Pannello Ormonale */}
                    <GruppoContext.Provider value="Ormoni">
                        <HormonalAndInflammatoryPanels showPregnancy={showPregnancy} renderBloodInput={renderBloodInput} />
                    </GruppoContext.Provider>

                    {/* Pannello Celiachia */}
                    <GruppoContext.Provider value="Nutrizione">
                        <NutritionalPanels renderBloodInput={renderBloodInput} />
                    </GruppoContext.Provider>

                    {/* Pannello Emocromocitometrico */}
                    <GruppoContext.Provider value="Emocromo">
                        <BloodAndInfectionPanels renderBloodInput={renderBloodInput} />
                    </GruppoContext.Provider>

                    {/* Pannello Cardiologia */}
                    <GruppoContext.Provider value="Altri">
                        <SpecialistPanels renderBloodInput={renderBloodInput} />
                    </GruppoContext.Provider>
                </div>{' '}
                {/* <--- IL DIV SI CHIUDE QUI, DENTRO LA SECTION */}
            </CollapsibleSection>
        </div>
    );
};
