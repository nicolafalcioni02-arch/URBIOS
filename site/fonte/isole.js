// Le isole dell'allenamento nel sito: la stessa scena 3D dell'app (src/patient/ui/mondo/strada3d.js). La carica site.js, solo quando ci si arriva.
// Dopo una modifica: npx esbuild site/fonte/isole.js --bundle --minify --format=iife --outfile=site/isole.js
import { strada } from '../../src/patient/ui/mondo/strada3d.js';

const el = document.querySelector('[data-isole]'), calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tappe = [0, 1, 2, 3].flatMap((w) => [1, 2, 3, 4, 5].map((n) => ({ w, n, state: w === 0 && n < 3 ? 'done' : 'todo', parte: 0 })));
el.addEventListener('wheel', (e) => e.stopPropagation(), { capture: true, passive: true });   // la rotella scorre la pagina, non le settimane
let scena = null;
const accendi = () => { scena = strada(el, { tappe, qui: 2, scelta: 2, calmo, spazio: () => ({ su: 24, giu: 24 }), onPosizioni() {}, onPagina() {}, onTocco: (i) => { if (i < tappe.length) scena.scegli(i); } }); el.classList.add('viva'); };
// fuori dallo schermo la scena si chiude: non consuma batteria mentre si legge altro
new IntersectionObserver(([v]) => { if (v.isIntersecting && !scena) accendi(); else if (!v.isIntersecting && scena) { scena.chiudi(); scena = null; el.classList.remove('viva'); } }, { rootMargin: '120px' }).observe(el);
