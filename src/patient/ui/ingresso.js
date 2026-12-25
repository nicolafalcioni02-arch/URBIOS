// L'ingresso dell'app, la parte senza schermate: a che punto era chi ha chiuso a metà, e che browser è questo.
// Il passo sta in localStorage (non c'è ancora la cassaforte) e si cancella appena l'accesso è creato.
const K = 'urbios_pt_ingresso';
// 'consenso' = presentazione e nome già fatti. Il consenso non si ricorda mai: si richiede.
export const leggiPasso = () => { try { return localStorage.getItem(K) || ''; } catch { return ''; } };
export const segnaPasso = (p) => { try { if (p) localStorage.setItem(K, p); else localStorage.removeItem(K); } catch { /* si ricomincia da capo, nient'altro */ } };

// Dove siamo, dal nome del browser. `interno` = la finestrella di un'altra app (Instagram, Facebook…) o, su iPhone, un browser
// diverso da Safari: da lì la schermata Home può mancare, e quello che si scrive può andare perso.
export const browser = (ua) => {
    const iphone = /iPhone|iPad|iPod/.test(ua);
    const app = /Instagram|FBAN|FBAV|FB_IAB|Line\/|TikTok|musical_ly|BytedanceWebview|LinkedInApp|Snapchat/i.test(ua);
    return { iphone, interno: app || (iphone ? /CriOS|FxiOS|EdgiOS|OPT\/|GSA\//.test(ua) || !/Safari\//.test(ua) : /; wv\)/.test(ua)) };
};
