const SHELL = 'shell-7033370917', AUDIO = 'narration-v1';
const FILES = ["./","art/attention.webp","art/beach.webp","art/belief.webp","art/city.webp","art/cosmos.webp","art/domains.webp","art/emotion.webp","art/forest.webp","art/future.webp","art/hero.webp","art/home.webp","art/journal.webp","art/mountain.webp","art/movies.webp","art/parallel.webp","art/portal.webp","art/viewpoint.webp","art/zero.webp","assets/More-CHCU2MJS.js","assets/cormorant-garamond-extra-500-normal-BR-VT00R.woff2","assets/cormorant-garamond-extra-600-normal-8Yar1YJL.woff2","assets/cormorant-garamond-latin-500-normal-DrxzzLG7.woff2","assets/cormorant-garamond-latin-600-normal-B-Sl3rwT.woff2","assets/cormorant-garamond-latin-ext-500-normal-Cv9r7WoK.woff2","assets/cormorant-garamond-latin-ext-600-normal-CHuunyKy.woff2","assets/index-BTiFOLX0.js","assets/index-BkEtncZ4.css","assets/inter-extra-wght-normal-dNoCuWtW.woff2","assets/inter-latin-ext-wght-normal-CF-CbOKD.woff2","assets/inter-latin-wght-normal-CKz6SPC4.woff2","audio/silence.mp3","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png","icons/splash-1179x2556.png","index.html","manifest.webmanifest"];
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
