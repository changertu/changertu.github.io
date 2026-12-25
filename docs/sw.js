// The app kept on the device (service worker, 2026-12-25; course/DESIGN.md 启动). It opens from here without waiting for the network,
// and works without one. V and SHELL are written by scripts/stamp.py: a new version changes this file, the browser notices at the next
// opening, fetches everything of the new version behind the scenes, and the opening after that uses it. All or nothing: an update that
// did not come through completely is not used.
//   shell   the page, scripts and styles of one version         from here; new version = new store (the last two are kept)
//   data    course.json and the other start files               from here at once, checked for changes behind it (seen at the next opening)
//   audio, vendor   never change under the same address          from here once heard / used
//   pictures, stroke order                                       from here at once, checked behind it
// Everything else goes to the network as always: the admin's pages and files, other sites (Firebase, GitHub), the speech model (it has
// a store of its own, asr-worker.js). The admin gets the network first, to see changes at once.
// To switch all this off: replace this file by   self.addEventListener('install',()=>skipWaiting());self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('le-')).map(x=>caches.delete(x)))).then(()=>registration.unregister())))
const V = 'd35d1ebf';
const SHELL = ['app.js?v=d35d1ebf', 'style.css?v=d35d1ebf', 'asr-worker.js?v=d35d1ebf', 'scene-kit.js?v=d35d1ebf', 'admin-mode.js?v=d35d1ebf', 'level-test.js?v=d35d1ebf', 'placement.js?v=d35d1ebf', 'install-guide.js?v=d35d1ebf', 'cloud.js?v=d35d1ebf', 'sync-merge.js?v=d35d1ebf', 'test-mode.js?v=d35d1ebf', 'admin-menu.js?v=d35d1ebf', 'practice.js?v=d35d1ebf', 'review-mix.js?v=d35d1ebf', 'vendor/firebase/firebase-13.5.1.js', 'logo-head.svg', 'mascot.svg', 'icon.svg', 'guide/happy.svg', 'guide/point.svg', 'guide/wave.svg'];
const START = ['course', 'badges', 'audio-overrides', 'human-audio', 'app-settings', 'alike', 'char-parts'].map(f => `data/${f}.json`);
const DATA = [...START, 'data/placement.json'];
const STORE = `le-shell-${V}`, META = 'le-meta', MAX_AUDIO = 3000;
const BASE = self.registration.scope, abs = p => new URL(p, BASE).href, PAGE = abs('index.html');

self.addEventListener('install', e => { e.waitUntil(install().then(() => self.skipWaiting())); });
async function install() {
  const get = async (p, cache) => { const r = await fetch(abs(p), { cache }); if (!r.ok) throw new Error(`${p} ${r.status}`); return r; };
  const page = await get('./?sw=' + V, 'reload'), html = await page.clone().text();
  if (!html.includes(`app.js?v=${V}`)) throw new Error('the page of this version is not out yet');       // tried again at the next opening
  const files = await Promise.all(SHELL.map(async p => [p, await get(p, p.includes('?v=') ? 'default' : 'no-cache')]));
  const data = await caches.open('le-data');
  await Promise.all(START.map(async p => { if (!await data.match(abs(p))) await data.put(abs(p), await get(p, 'no-cache')); }));
  const c = await caches.open(STORE);
  await Promise.all(files.map(([p, r]) => c.put(abs(p), r)));
  await c.put(PAGE, new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));     // last: a store with a page is complete
}
self.addEventListener('activate', e => { e.waitUntil((async () => {
  const old = (await caches.keys()).filter(k => k.startsWith('le-shell-') && k !== STORE);
  await Promise.all(old.slice(0, -1).map(k => caches.delete(k)));                                          // the version before stays for pages still open
  await self.clients.claim();
})()); });

// who is the admin: told by app.js at each start
let admin = null;
const isAdmin = async () => admin ??= !!await (await caches.open(META)).match(abs('admin'));
self.addEventListener('message', e => {
  if (e.data && 'admin' in e.data) { admin = !!e.data.admin; e.waitUntil(caches.open(META).then(c => admin ? c.put(abs('admin'), new Response('1')) : c.delete(abs('admin')))); }
});

const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(no, ms, new Error('slow')))]);
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || !r.url.startsWith(BASE)) return;
  const p = u.pathname.slice(new URL(BASE).pathname.length);
  if (r.mode === 'navigate') { if (p === '' || p === 'index.html') e.respondWith(page(r)); return; }
  if (/\.(js|mjs|css)$/.test(p) && u.search.startsWith('?v=') && !p.startsWith('admin/')) return e.respondWith(caches.match(r.url).then(h => h || fetch(r)));
  if (DATA.includes(p)) return e.respondWith(isAdmin().then(a => a ? fresh(e, 'le-data', p) : behind(e, 'le-data', p)));
  if (p.startsWith('audio/') && !u.searchParams.has('again')) return e.respondWith(once(e, 'le-audio', r.url));
  if (p.startsWith('vendor/')) return e.respondWith(once(e, 'le-files', r.url));
  if (/^(data\/strokes\/.+\.json|badges\/.+|guide\/.+|[\w-]+\.(svg|png|webmanifest))$/.test(p)) return e.respondWith(behind(e, 'le-files', p));
});

async function page(r) {
  const have = await (await caches.open(STORE)).match(PAGE);
  if (!have) return fetch(r);
  if (!await isAdmin()) return have;
  try { const n = await within(fetch(r), 5000); return n.ok ? n : have; } catch (e) { return have; }
}
// from the store at once; a change on the server goes into the store for the next time
async function behind(e, store, p) {
  const c = await caches.open(store), k = abs(p), have = await c.match(k) || await caches.match(k);      // or the one that came with the version
  const news = fetch(k, { cache: 'no-cache' }).then(async n => {
    if (n.ok && (!have || !n.headers.get('etag') || n.headers.get('etag') !== have.headers.get('etag'))) await c.put(k, n.clone());
    return n;
  });
  if (!have) return news;
  e.waitUntil(news.catch(() => {}));
  return have;
}
async function fresh(e, store, p) {
  const c = await caches.open(store), k = abs(p);
  try { const n = await within(fetch(k, { cache: 'no-cache' }), 8000); if (n.ok) { e.waitUntil(c.put(k, n.clone())); return n; } } catch (x) { /* the store then */ }
  return await c.match(k) || fetch(k);
}
// the same address is always the same file: fetched once
let puts = 0;
async function once(e, store, url) {
  const c = await caches.open(store), have = await c.match(url) || await caches.match(url), range = e.request.headers.get('range');
  if (have) return range ? part(have, range) : have;
  if (range) return fetch(e.request);                                                                      // the player asks for pieces: straight from the network
  const n = await fetch(e.request);
  if (n.status === 200) e.waitUntil(c.put(url, n.clone()).then(async () => {
    if (store === 'le-audio' && ++puts % 100 === 0) { const ks = await c.keys(); await Promise.all(ks.slice(0, Math.max(0, ks.length - MAX_AUDIO)).map(x => c.delete(x))); }   // the oldest go
  }).catch(() => { /* no room */ }));
  return n;
}
async function part(res, range) {                                                                          // Safari's player wants its pieces
  const b = await res.arrayBuffer(), m = /bytes=(\d*)-(\d*)/.exec(range) || [];
  const from = m[1] ? +m[1] : Math.max(0, b.byteLength - +m[2]), to = m[1] && m[2] ? Math.min(+m[2], b.byteLength - 1) : b.byteLength - 1;
  if (from >= b.byteLength) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${b.byteLength}` } });
  return new Response(b.slice(from, to + 1), { status: 206, headers: { 'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${from}-${to}/${b.byteLength}`, 'Accept-Ranges': 'bytes', 'Content-Length': String(to + 1 - from) } });
}
