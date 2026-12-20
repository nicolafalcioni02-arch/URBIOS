import React, { useState, useEffect } from 'react';
import { ShaderCanvas } from '../components/visuals/ShaderCanvas';
import { nomeProf } from '../logic/titolo';

// Saluto dopo l'ingresso: la sfera sfocata sotto e il nome del professionista grande.
export const WelcomeView = ({ data, onComplete }) => {
    const nome = nomeProf(data?.utente);
    const [isExiting, setIsExiting] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => {
            setIsExiting(true);
            setTimeout(onComplete, 800);
        }, 3000);
        return () => clearTimeout(timer);
    }, [onComplete]);

    return (
        <div className={`wv ${isExiting ? 'fade-exit-active' : ''}`}>
            <div className="wv-sfera welcome-reveal">
                <ShaderCanvas size={600} className="rounded-full" />
            </div>
            <div className="wv-testo welcome-reveal">
                <span className="wv-marchio">U R B I O S</span>
                <p className="wv-ciao">Ciao</p>
                <h1 className="wv-nome">{nome}</h1>
            </div>
        </div>
    );
};
