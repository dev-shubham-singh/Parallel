const SHELL = 'shell-__VERSION__', AUDIO = 'narration-v1';
const FILES = __FILES__;
self.addEventListener('install', e => e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== SHELL && k !== AUDIO).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.includes('/audio/')) {
    e.respondWith(audio(e.request));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true, ignoreVary: true }).then(hit => hit || fetch(e.request).catch(() => caches.match('./'))));
});
// Safari asks for byte ranges when an <audio> element loads a file, so answer them from the cache.
async function audio(req) {
  const cache = await caches.open(AUDIO);
  let res = (await cache.match(req.url, { ignoreVary: true })) || (await caches.match(req.url, { ignoreVary: true }));
  if (!res) { res = await fetch(req.url); if (res.status === 200) await cache.put(req.url, res.clone()); }
  const range = /bytes=(\d+)-(\d*)/.exec(req.headers.get('range') || '');
  if (!range || res.status !== 200) return res;
  const buf = await res.arrayBuffer(), from = +range[1], to = range[2] ? Math.min(+range[2], buf.byteLength - 1) : buf.byteLength - 1;
  return new Response(buf.slice(from, to + 1), { status: 206, headers: { 'Content-Type': 'audio/mpeg', 'Content-Range': `bytes ${from}-${to}/${buf.byteLength}`, 'Content-Length': String(to - from + 1), 'Accept-Ranges': 'bytes' } });
}
