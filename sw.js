// Offline cache. Bump VERSION when files change.
const VERSION = "nq-v10";
const SHELL = ["./", "index.html", "css/app.css", "js/app.js", "data/learn.js", "data/questions.js", "data/masumeen.js", "data/duas.js", "data/people.js",
  "fonts/nastaliq-400.woff2", "fonts/nastaliq-700.woff2", "fonts/nastaliq-latin-400.woff2",
  "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  const isCode = /\.(js|css|html|webmanifest)$|\/$/.test(new URL(e.request.url).pathname);
  if (isCode) { // network first, so updates show up
    e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request)));
  } else { // images and fonts: cache first
    e.respondWith(caches.match(e.request).then(m => m || fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); } return r; })));
  }
});
