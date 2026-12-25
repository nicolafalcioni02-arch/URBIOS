import React, { useEffect } from 'react';
import { UrbiosLogo } from '../../brand/UrbiosLogo.jsx';
import { liquido } from './mondo/forme.js';
import { AuthShell } from './bits.jsx';

// La schermata dei guasti, una sola per tutti. `semplice`: senza le sferette, per quando potrebbero essere loro a non andare.
export const Guasto = ({ testo, onRiprova, onTogli, semplice }) => {
    useEffect(() => { liquido.livello = .04; }, []);
    return (
        <AuthShell title="Un attimo di confusione" arte={semplice ? <UrbiosLogo size={132} className="in-logo" /> : undefined}>
            <div className="in-f" role="alert">
                <p className="in-aiuto is-lungo">{testo}</p>
                <button type="button" className="pt-cta" onClick={onRiprova}>Riprova</button>
                {onTogli && <button type="button" className="in-altro" onClick={onTogli}>Togli il piano e riprendilo</button>}
            </div>
        </AuthShell>
    );
};

// Se una schermata va in errore non resta bianca: si riprova e, se non basta, si tolgono i piani (il diario resta).
// Senza `onTogli` sta attorno a tutta l'app: riprovare vuol dire ricaricarla.
export class Riparo extends React.Component {
    constructor(props) { super(props); this.state = { errore: false, volte: 0, male: false }; }

    static getDerivedStateFromError() { return { errore: true }; }

    render() {
        const { children, onTogli, tutta } = this.props, { errore, volte, male } = this.state;
        if (!errore) return children;
        if (tutta) return <Guasto semplice testo="Riprova. Se non basta, chiudi l’app e riaprila." onRiprova={() => window.location.reload()} />;
        return <Guasto testo={male ? 'Non ci sono riuscito, riprova.' : 'Il tuo diario è al suo posto.' + (volte && onTogli ? ' Se non basta riprovare, togli il piano: lo riprendi dal foglio o dal messaggio.' : '')}
            onRiprova={() => this.setState({ errore: false, volte: volte + 1, male: false })}
            onTogli={volte && onTogli ? () => { this.setState({ male: false }); onTogli().then(() => this.setState({ errore: false, volte: 0 })).catch(() => this.setState({ male: true })); } : null} />;
    }
}
