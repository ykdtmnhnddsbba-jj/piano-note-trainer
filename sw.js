/* Piano Note Trainer — Service Worker（ホーム画面に追加・オフラインで練習）
 *
 * ・画面のファイル（HTML/JS/CSS）は「ネット優先」：つながっていれば常に最新、つながらなければ保存した版で動く
 * ・ピアノ音源・楽譜描画ライブラリ・フォント・アイコン・立体版の画像（?v=で版が変わる）は「保存優先」：一度読めば次からは電波なしで使える
 * ・Google のログインやドライブの通信には触らない
 * ・VERSION が変わると古い保存は削除する（tools/bump-version.sh が更新する）
 */
<<<<<<< HEAD
const VERSION = 'v202612231009';
=======
const VERSION = 'v202612231009';
>>>>>>> origin/main
const CODE = 'pnt-code-' + VERSION;
const ASSETS = 'pnt-assets-v1';   // 音源などは中身が変わらないので版をまたいで使い回す

const PRECACHE = [
  './', './index.html', './manifest.webmanifest', './icon.svg',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CODE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) {
      if (k.startsWith('pnt-code-') && k !== CODE) await caches.delete(k);
    }
    await self.clients.claim();
  })());
});

function isAsset(url) {
  return url.pathname.includes('/samples/') || url.pathname.includes('/icons/') || url.pathname.includes('/img/g3d/') || /\/img\/(gachan-art|garden|garden-bg|trophy|room|recital)\//.test(url.pathname) ||
    url.hostname === 'cdn.jsdelivr.net' || url.hostname === 'fonts.gstatic.com';
}
function isCode(url) {
  if (url.hostname === 'fonts.googleapis.com') return true;   // フォントの CSS
  if (url.origin !== self.location.origin) return false;
  return true;   // このサイトと、同じドメインの共通部品（../portal/lib/）
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('googleapis.com') && url.hostname !== 'fonts.googleapis.com') return;  // ドライブ API
  if (url.hostname === 'accounts.google.com') return;
  if (isAsset(url)) {
    e.respondWith((async () => {
      const cache = await caches.open(ASSETS);
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
      return res;
    })());
    return;
  }
  if (isCode(url)) {
    e.respondWith((async () => {
      const cache = await caches.open(CODE);
      try {
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      } catch (err) {
        const hit = await cache.match(req, { ignoreSearch: req.mode === 'navigate' });
        if (hit) return hit;
        if (req.mode === 'navigate') {
          const home = await cache.match('./');
          if (home) return home;
        }
        throw err;
      }
    })());
  }
});
