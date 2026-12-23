// Aprire l'AI: nella sua app sul telefono, oppure nel suo sito.
// ios è lo schema dell'app (nessuna delle tre aziende lo documenta per una chat nuova: se non si apre resta il link al sito);
// su Android l'intent apre l'app e, se non c'è, il sito.
export const AI = [
    { nome: 'ChatGPT', di: 'OpenAI', web: 'https://chatgpt.com/', ios: 'chatgpt://', android: 'com.openai.chatgpt' },
    { nome: 'Claude', di: 'Anthropic', web: 'https://claude.ai/new', ios: 'claude://', android: 'com.anthropic.claude' },
    { nome: 'Gemini', di: 'Google', web: 'https://gemini.google.com/app', ios: 'googlegemini://', android: 'com.google.android.apps.bard' },
];

export const suTelefono = () => window.matchMedia?.('(pointer: coarse)').matches;

const DOVE = 'urbios_ai_dove';
export const leggiDove = () => (localStorage.getItem(DOVE) === 'app' ? 'app' : 'sito');
export const salvaDove = (d) => localStorage.setItem(DOVE, d);

export const apriAi = (ai, dove) => {
    if (dove !== 'app') return void window.open(ai.web, '_blank', 'noopener');
    if (/Android/i.test(navigator.userAgent)) {
        const u = new URL(ai.web);
        window.location.href = `intent://${u.host}${u.pathname}#Intent;scheme=https;package=${ai.android};S.browser_fallback_url=${encodeURIComponent(ai.web)};end`;
    } else window.location.href = ai.ios;
};

export const copyText = async (text) => {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;opacity:0';
        document.body.appendChild(ta);
        ta.select();
        let ok = false;
        try { ok = document.execCommand('copy'); } catch { /* si copia a mano dal testo mostrato */ }
        ta.remove();
        return ok;
    }
};
