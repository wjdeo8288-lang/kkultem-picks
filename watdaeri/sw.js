// 왔다대리 서비스 워커 v60 — 항상 네트워크에서 새 파일 받기, 실패 시 캐시로 화면 열기
//   · 페이지별 오프라인 폴백 (index.html / driver.html / admin.html)
//   · 역할별 PWA 매니페스트 3종 (manifest · driver-manifest · admin-manifest) 캐시
const VERSION = 'v60';
const CACHE = 'watdaeri-' + VERSION;
const ASSETS = [
  './', './index.html', './driver.html', './admin.html',
  './manifest.webmanifest', './driver-manifest.webmanifest', './admin-manifest.webmanifest',
  './icon-192.png', './icon-512.png', './icon-maskable-192.png', './icon-maskable-512.png',
  './apple-touch-icon.png', './icon_thumb.png', './icon_fast.png', './watdaeri-print-mockup.png',
  './assets/wad_stage1_dispatch.wav', './assets/wad_stage2_near.wav', './assets/wad_stage3_done.wav'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

function offlineFallback(request) {
  let path = '';
  try { path = new URL(request.url).pathname; } catch (e) {}
  if (/\/driver\.html$/.test(path)) return caches.match('./driver.html');
  if (/\/admin\.html$/.test(path)) return caches.match('./admin.html');
  return caches.match('./index.html');
}

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // Supabase·카카오 등 외부 도메인 요청은 가로채지 않는다
  let sameOrigin = false;
  try { sameOrigin = new URL(e.request.url).origin === self.location.origin; } catch (err) {}
  if (!sameOrigin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-store' })
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(e.request).then((m) => m || offlineFallback(e.request))
      )
  );
});
