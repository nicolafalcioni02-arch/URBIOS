// Service worker dei due programmi (URBIOS e Laboratorio): dopo la prima apertura si aprono anche senza internet.
// In cache SOLO il programma e i caratteri: mai archivi né dati. Versione e nome li scrive la build (vite.config.js).
const NOME = 'urbios-' + '__NOME__' + '-';
const CACHE = NOME + '__VERSION__';
const FILES = '__FILES__';
const CARATTERI = '__CARATTERI__'; // fogli di stile di Google Fonts usati dal programma

// I caratteri si prendono tutti alla prima volta (solo l'alfabeto latino): se uno manca il programma funziona lo stesso.
const prendiCaratteri = async (c) => {
  for (const url of CARATTERI) {
    try {
      if (await c.match(url, { ignoreVary: true })) continue;
      const r = await fetch(url); if (!r.ok) continue;
      const css = await r.clone().text();
      const file = [...css.matchAll(/\/\* latin \*\/[^}]*?url\((https:[^)]+)\)/g)].map((m) => m[1]);
      await Promise.all([...new Set(file)].map((f) => c.add(f)));
      await c.put(url, r); // per ultimo: se si interrompe, la volta dopo ci riprova
    } catch { /* senza rete: al prossimo aggiornamento */ }
  }
};

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await c.addAll(FILES.map((f) => new Request(f, { cache: 'no-cache' })));
  // un file solo, già tutto in memoria: la versione nuova può subentrare subito, si vede alla riapertura
  await self.skipWaiting();
})()));

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(NOME) && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
  await prendiCaratteri(await caches.open('urbios-caratteri'));
})()));

self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.host)) {
    e.respondWith(caches.match(r.url, { ignoreVary: true }).then((m) => m || fetch(r)));
    return;
  }
  if (u.origin !== self.location.origin || !u.href.startsWith(self.registration.scope)) return;
  // prima la copia sul computer: si apre subito. La versione nuova la scarica il browser da sé, accorgendosi che questo file è cambiato.
  const chiave = r.mode === 'navigate' ? './' : r;
  e.respondWith(caches.open(CACHE).then((c) => c.match(chiave, { ignoreSearch: true, ignoreVary: true })).then((m) => m || fetch(r)));
});
