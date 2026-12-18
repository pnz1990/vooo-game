// Vooo plays offline. The game is all code (no asset files, no network calls), so once it has been
// opened, every file it is made of is kept here and served when there is no connection. Online,
// the network always comes first, so a new build is picked up straight away.
const CACHE = 'vooo-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true }).then(
          // the title's 3D overlook (graphics/) is its own app: never stand the game in for it
          (hit) => hit ?? (new URL(req.url).pathname.includes('/graphics/') ? Response.error() : caches.match('./index.html')),
        ),
      ),
  );
});
