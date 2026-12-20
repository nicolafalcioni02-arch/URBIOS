import React, { useState, useEffect } from 'react';
import { ShaderCanvas } from '../components/visuals/ShaderCanvas';
import { nomeProf } from '../logic/titolo';

// Saluto dopo l'ingresso: la stessa sfera nitida e lo stesso fondo della prima schermata, col nome sotto.
export const WelcomeView = ({ data, onComplete }) => {
    const nome = nomeProf(data?.utente);
    const [isExiting, setIsExiting] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => {
            setIsExiting(true);
            setTimeout(onComplete, 600);
        }, 2200);
        return () => clearTimeout(timer);
    }, [onComplete]);

    return (
        <div className={`start-wrap st-home ${isExiting ? 'fade-exit-active' : ''}`} style={{ justifyContent: 'center' }}>
            <div className="st-testa welcome-reveal" style={{ marginTop: 0 }}>
                <div className="st-sfera">
                    <ShaderCanvas size={220} className="rounded-full" />
                    <span style={{ fontSize: 60 }} aria-hidden="true">Ciao</span>
                </div>
                <h1 style={{ margin: '28px 0 0', fontSize: 'clamp(30px, 4vw, 44px)' }}>{nome}</h1>
            </div>
        </div>
    );
};
