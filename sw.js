const CACHE = 'qualiaktib-v1.0.0';
const FILES = [
 "./", "./index.html", "./privacy.html", "./manifest.webmanifest",
 "./preact.min.js", "./htm.js", "./lib.js", "./content.js", "./app.js", "./fonts.css",
 "./icons/favicon-48.png", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png", "./icons/apple-touch-icon.png",
 "./fonts/inter-greek-400-normal.woff2",
 "./fonts/inter-greek-500-normal.woff2",
 "./fonts/inter-greek-600-normal.woff2",
 "./fonts/inter-greek-700-normal.woff2",
 "./fonts/inter-latin-400-normal.woff2",
 "./fonts/inter-latin-500-normal.woff2",
 "./fonts/inter-latin-600-normal.woff2",
 "./fonts/inter-latin-700-normal.woff2",
 "./fonts/inter-latin-ext-400-normal.woff2",
 "./fonts/inter-latin-ext-500-normal.woff2",
 "./fonts/inter-latin-ext-600-normal.woff2",
 "./fonts/inter-latin-ext-700-normal.woff2",
 "./fonts/nunito-latin-800-normal.woff2",
 "./fonts/nunito-latin-900-normal.woff2",
 "./fonts/nunito-latin-ext-800-normal.woff2",
 "./fonts/nunito-latin-ext-900-normal.woff2",
 "./fonts/space-grotesk-latin-600-normal.woff2",
 "./fonts/space-grotesk-latin-700-normal.woff2",
 "./fonts/space-grotesk-latin-ext-600-normal.woff2",
 "./fonts/space-grotesk-latin-ext-700-normal.woff2"
];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return res; })));
});
