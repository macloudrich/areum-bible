// 서비스 워커: 한 번 열어 본 뒤에는 인터넷 없이도 읽을 수 있게 파일을 저장해 둔다.
// 앱 파일이나 본문을 고치면 VERSION 숫자를 올려야 기존 사용자에게 새 파일이 전달된다.
const VERSION = 'v6';
const CACHE = 'bible-' + VERSION;
const SHELL = ["./", "index.html", "install.html", "share.html", "manifest.webmanifest", "css/app.css", "js/app.js", "js/books.js", "js/parse.js", "js/data.js", "js/store.js", "js/tts.js", "js/voice.js", "js/install.js", "js/qr.js","js/courses.js","js/card.js","js/config.js","js/fonts.js","js/icons.js","js/votd.js", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png", "data/versions.json","data/krv/index.json"];
const FONT_CACHE = 'bible-fonts'; // 글꼴은 버전이 바뀌어도 지우지 않는다
const FONT_HOSTS = ['cdn.jsdelivr.net', 'hangeul.pstatic.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];
const BOOKS = Array.from({ length: 66 }, (_, i) => `data/krv/books/${i}.json`);

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(SHELL);                                   // 필수 파일
    await Promise.allSettled(BOOKS.map((u) => c.add(u)));    // 성경 66권(실패해도 설치는 진행)
    self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('bible-') && k !== CACHE && k !== FONT_CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (FONT_HOSTS.includes(url.hostname)) {           // 글꼴: 한 번 받으면 저장해 두고 오프라인에서도 사용
    e.respondWith((async () => {
      const c = await caches.open(FONT_CACHE), hit = await c.match(req);
      if (hit) return hit;
      try { const res = await fetch(req); if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; } catch { return Response.error(); }
    })());
    return;
  }
  if (url.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try { const res = await fetch(req); if (res.ok) c.put(req, res.clone()); return res; }
    catch { if (req.mode === 'navigate') return (await c.match('index.html')) || Response.error(); return Response.error(); }
  })());
});
