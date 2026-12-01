// Service worker: offline werken. Versienummer ophogen = nieuwe cache, oude wordt gewist.
const VERSIE = 'topo-v11';

const APP_BESTANDEN = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/app.css', 'css/kaart.css', 'css/oefenen.css', 'css/typen.css', 'css/effecten.css', 'css/correctie.css',
  'js/main.js', 'js/opslag.js', 'js/opdracht.js', 'js/ui.js',
  'js/kaart.js', 'js/sessie.js', 'js/nakijken.js', 'js/geluid.js', 'js/effecten.js',
  'js/schermen/start.js', 'js/schermen/profielen.js', 'js/schermen/kiezen.js', 'js/schermen/uitslag.js',
  'js/schermen/slepen.js', 'js/schermen/aanwijzen.js', 'js/schermen/typen.js', 'js/schermen/correctie.js',
  'fonts/arimo-400.woff2', 'fonts/arimo-700.woff2', 'fonts/arimo-400-italic.woff2', 'fonts/arimo-700-italic.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
];
// Topobladen: alles wat in opdrachten/index.json staat, wordt meegenomen voor offline gebruik.
async function opdrachtBestanden() {
  const lijst = ['opdrachten/index.json'];
  try {
    const r = await fetch(new Request('opdrachten/index.json', { cache: 'reload' }));
    const index = await r.json();
    for (const o of index) {
      if (!o || !o.id) continue;
      lijst.push(`opdrachten/${o.id}/opdracht.json`, `opdrachten/${o.id}/kaart.svg`);
    }
  } catch (e) { lijst.push('opdrachten/west-europa/opdracht.json', 'opdrachten/west-europa/kaart.svg'); }
  return lijst;
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSIE);
    // Elk bestand apart: een bestand dat (nog) niet bestaat mag de installatie niet laten mislukken.
    const opdrachten = await opdrachtBestanden();
    await Promise.all([...APP_BESTANDEN, ...opdrachten].map(async (pad) => {
      try {
        const antwoord = await fetch(new Request(pad, { cache: 'reload' }));
        if (antwoord.ok) await cache.put(pad, antwoord);
      } catch (e) { /* overslaan */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const namen = await caches.keys();
    await Promise.all(namen.filter((n) => n.startsWith('topo-') && n !== VERSIE).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

function isOpdracht(url) {
  return url.pathname.startsWith(new URL('opdrachten/', self.registration.scope).pathname);
}

async function cacheEerst(request) {
  const cache = await caches.open(VERSIE);
  const treffer = await cache.match(request, { ignoreSearch: true });
  if (treffer) return treffer;
  const antwoord = await fetch(request);
  if (antwoord.ok && antwoord.type === 'basic') cache.put(request, antwoord.clone());
  return antwoord;
}

// Eerst uit de cache tonen, op de achtergrond verversen
async function oudMaarSnel(event) {
  const cache = await caches.open(VERSIE);
  const treffer = await cache.match(event.request, { ignoreSearch: true });
  const ververs = fetch(event.request).then((antwoord) => {
    if (antwoord.ok) cache.put(event.request, antwoord.clone());
    return antwoord;
  });
  if (treffer) {
    event.waitUntil(ververs.catch(() => {}));
    return treffer;
  }
  return ververs;
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(VERSIE);
      return (await cache.match('index.html')) || (await cache.match('./')) || fetch(request);
    })());
    return;
  }
  event.respondWith(isOpdracht(url) ? oudMaarSnel(event) : cacheEerst(request));
});
