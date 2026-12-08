// 서비스워커 — "배포하면 바로 반영" 방식 (매일한장과 같은 방식)
// 1) 앱 파일·본문은 항상 서버에 새 버전이 있는지 먼저 확인(no-cache)하고, 인터넷이 없을 때만 저장본을 쓴다.
// 2) VERSION 은 배포할 때 GitHub Actions 가 자동으로 바꾼다(scripts/build_dist.sh). 손으로 고칠 필요 없음.
const VERSION = 'dev';
const CACHE = 'bible-app-' + VERSION;       // 앱 화면 파일(버전마다 새로)
const DATA_CACHE = 'bible-data';             // 성경 본문(버전이 바뀌어도 유지, 바뀐 파일만 새로 받음)
const FONT_CACHE = 'bible-fonts';            // 글꼴(유지)
const KEEP = [CACHE, DATA_CACHE, FONT_CACHE];
const SHELL = ["./", "index.html", "install.html", "share.html", "manifest.webmanifest", "css/app.css", "js/app.js", "js/books.js", "js/parse.js", "js/data.js", "js/store.js", "js/tts.js", "js/voice.js", "js/install.js", "js/qr.js","js/courses.js","js/card.js","js/config.js","js/fonts.js","js/icons.js","js/votd.js","js/scenes.js","js/badges.js","js/photos.js","js/study.js","icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png", "data/versions.json","data/krv/index.json"];
const BOOKS = [...Array.from({ length: 66 }, (_, i) => `data/krv/books/${i}.json`), 'data/notes.json'];
const FONT_HOSTS = ['cdn.jsdelivr.net', 'hangeul.pstatic.net', 'fonts.googleapis.com', 'fonts.gstatic.com', 'images.unsplash.com'];
const isData = (path) => /\/data\//.test(path);

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(SHELL.map((f) => new Request(f, { cache: 'reload' })));
    const d = await caches.open(DATA_CACHE);   // 본문은 아직 없는 권만 미리 받기
    await Promise.allSettled(BOOKS.map(async (u) => { if (!(await d.match(u))) await d.add(u); }));
  })());
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (!KEEP.includes(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (FONT_HOSTS.includes(url.hostname)) {           // 글꼴·장면 사진: 한 번 받으면 계속 사용(오프라인)
    e.respondWith((async () => {
      const c = await caches.open(FONT_CACHE), hit = await c.match(req);
      if (hit) return hit;
      try { const res = await fetch(req); if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; } catch { return Response.error(); }
    })());
    return;
  }
  if (url.origin !== location.origin) return;
  // 같은 사이트 파일: 서버 먼저(no-cache = 바뀐 게 없으면 304로 가볍게), 실패하면 저장본
  e.respondWith((async () => {
    const store = await caches.open(isData(url.pathname) ? DATA_CACHE : CACHE);
    try {
      const res = await fetch(url.href, { cache: 'no-cache', credentials: 'same-origin' });
      if (res.ok) store.put(url.pathname.endsWith('/') ? req : url.href, res.clone());
      return res;
    } catch {
      return (await caches.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? (await caches.match('index.html')) : null) || Response.error();
    }
  })());
});
