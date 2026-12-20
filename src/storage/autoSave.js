// Salvataggio automatico per chi salva a mano (Safari, Firefox): ogni N minuti, se ci sono modifiche, scarica il file.
const KEY = 'urbios_autosave';
export const getAutoMinutes = () => Number(localStorage.getItem(KEY)) || 0;
export const setAutoMinutes = (m) => { if (m) localStorage.setItem(KEY, String(m)); else localStorage.removeItem(KEY); window.dispatchEvent(new Event('urbios-autosave')); };
