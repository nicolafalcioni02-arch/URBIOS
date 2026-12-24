import React from 'react';

// Se una schermata va in errore non resta bianca: si riprova, oppure si tolgono i piani (il diario resta).
export class Riparo extends React.Component {
    constructor(props) { super(props); this.state = { errore: false }; }

    static getDerivedStateFromError() { return { errore: true }; }

    render() {
        if (!this.state.errore) return this.props.children;
        return (
            <section className="pt-riparo" role="alert">
                <h1>Qualcosa non si apre</h1>
                <p>Il tuo diario è salvo. Riprova; se succede ancora togli i piani e aggiungili di nuovo dal foglio o dal messaggio.</p>
                <button type="button" className="pt-btn" onClick={() => this.setState({ errore: false })}>Riprova</button>
                {this.props.onTogli && <button type="button" className="pt-btn ghost" onClick={() => { this.props.onTogli().then(() => this.setState({ errore: false })); }}>Togli i piani</button>}
            </section>
        );
    }
}
