// Service worker dell'app paziente. In cache SOLO i file statici della build (shell): mai risposte del relay né dati clinici (SEC-110, SEC-122).
// Versione ed elenco dei file li scrive la build al posto dei due segnaposto qui sotto (vite.patient.config.js).
const CACHE = 'urbios-paziente-' + '__VERSION__';
const FILES = '__FILES__';

// Nessun skipWaiting: una versione nuova subentra solo alla riapertura, altrimenti cancellerebbe i file in uso a metà allenamento.
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'no-cache' }))))));   // mai la copia del browser: un patient.html vecchio di 10 minuti chiede file che qui non ci sono

// Si tolgono solo le cache vecchie dell'app. clients.claim SOLO alla primissima installazione (nessuna cache vecchia): senza, la prima apertura non ha la copia per i pezzi caricati dopo.
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => {
  const vecchie = ks.filter((k) => k.startsWith('urbios-paziente-') && k !== CACHE);
  return Promise.all(vecchie.map((k) => caches.delete(k))).then(() => vecchie.length || self.clients.claim());
})));

self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  // Altre origini (relay), metodi non GET o fuori scope: non si toccano, vanno in rete.
  if (r.method !== 'GET' || u.origin !== self.location.origin || !u.href.startsWith(self.registration.scope)) return;
  // Pagine: prima la rete, saltando la copia del browser (il sito la tiene 10 minuti: dopo un aggiornamento si apriva ancora la vecchia), copia in cache se manca il campo o non risponde in 4 s. ignoreSearch: patient.html?prova trova patient.html; la cartella da sola (…/paziente/) apre patient.html.
  if (r.mode === 'navigate' || u.pathname.endsWith('.html')) { e.respondWith(fetch(r.url, { cache: 'no-cache', credentials: 'same-origin', signal: AbortSignal.timeout?.(4000) }).then(async (x) => { if (x.status >= 500) throw x; return new Response(await x.blob(), x); }).catch(() => caches.match(r, { ignoreSearch: true, ignoreVary: true }).then((m) => m || caches.match('./patient.html', { ignoreVary: true })).then((m) => m || Response.error()))); return; }
  // Il resto (file con hash): prima la cache. Mai cache.put qui: la cache contiene solo ciò che è stato messo all'installazione.
  // ignoreVary: un server che risponde «Vary: Origin» farebbe mancare script e stili in cache (senza rete: pagina bianca).
  e.respondWith(caches.match(r, { ignoreVary: true }).then((m) => m || fetch(r)));
});
