// Garde une copie de la page pour qu'elle s'ouvre sans réseau.
// Avec du réseau, la version en ligne passe toujours en premier.
const CACHE = 'reperage-v1';
const FICHIERS = ['./', 'manifest.json', 'icone.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(noms => Promise.all(noms.filter(n => n.startsWith('reperage-') && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const reponse = await Promise.race([fetch(r), new Promise((_, non) => setTimeout(non, 4000))]);
      if (reponse && reponse.ok) cache.put(r, reponse.clone());
      return reponse;
    } catch (err) {
      return (await cache.match(r, { ignoreSearch: true })) || (r.mode === 'navigate' && await cache.match('./')) || Response.error();
    }
  })());
});
