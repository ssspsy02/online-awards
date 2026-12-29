/* ════════════════════════════════════════════════════════════════════════
   🏆 온라인 시상식 무대 — sw.js (오프라인 PWA) v1.1 / cache awards-v2
   · HTML·JS·CSS·JSON 요청은 network-first (오프라인/실패 시에만 캐시 폴백)
     → index.html 은 새 버전인데 app.js/styles.css/i18n.js/online.js 는 옛 캐시가
       섞여 실행되는 '버전 엇갈림' 차단. 등록 시 updateViaCache:'none'.
   · 이미지·폰트만 cache-first
   · 모든 경로는 상대 경로('./') — 하위 경로(/online-awards/) 배포에서도 안전
   · index.html 이 ./styles.css?v=1.1 · ./i18n.js?v=1.1 · ./firebase-config.js?v=1.1 ·
     ./online.js?v=1.1 · ./app.js?v=1.1 로 요청 → CORE_ASSETS 도 같은 ?v=1.1 URL 로
     precache, 오프라인 매치는 ignoreSearch 로 안전 폴백
   ════════════════════════════════════════════════════════════════════════ */
var CACHE_VERSION = 'awards-v2';
var CACHE_NAME = 'online-awards-' + CACHE_VERSION;

var CORE_ASSETS = [
  './',
  './index.html',
  './styles.css?v=1.1',
  './i18n.js?v=1.1',
  './firebase-config.js?v=1.1',
  './online.js?v=1.1',
  './app.js?v=1.1',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './assets/fonts/Galmuri11.woff2',
  './assets/fonts/Galmuri11-Bold.woff2',
  './assets/fonts/Galmuri9.woff2',
  './assets/fonts/Galmuri7.woff2',
  './assets/nekonin/pipo-nekonin001.png',
  './assets/nekonin/pipo-nekonin002.png',
  './assets/nekonin/pipo-nekonin003.png',
  './assets/nekonin/pipo-nekonin004.png',
  './assets/nekonin/pipo-nekonin005.png',
  './assets/nekonin/pipo-nekonin006.png',
  './assets/nekonin/pipo-nekonin007.png',
  './assets/nekonin/pipo-nekonin008.png',
  './assets/nekonin/pipo-nekonin009.png',
  './assets/nekonin/pipo-nekonin010.png',
  './assets/nekonin/pipo-nekonin011.png',
  './assets/nekonin/pipo-nekonin012.png',
  './assets/nekonin/pipo-nekonin013.png',
  './assets/nekonin/pipo-nekonin014.png',
  './assets/nekonin/pipo-nekonin015.png',
  './assets/nekonin/pipo-nekonin016.png',
  './assets/nekonin/pipo-nekonin017.png',
  './assets/nekonin/pipo-nekonin018.png',
  './assets/nekonin/pipo-nekonin019.png',
  './assets/nekonin/pipo-nekonin020.png',
  './assets/nekonin/pipo-nekonin021.png',
  './assets/nekonin/pipo-nekonin022.png',
  './assets/nekonin/pipo-nekonin023.png',
  './assets/nekonin/pipo-nekonin024.png',
  './assets/nekonin/pipo-nekonin025.png',
  './assets/nekonin/pipo-nekonin026.png',
  './assets/nekonin/pipo-nekonin027.png',
  './assets/nekonin/pipo-nekonin028.png',
  './assets/nekonin/pipo-nekonin029.png',
  './assets/nekonin/pipo-nekonin030.png',
  './assets/nekonin/pipo-nekonin031.png',
  './assets/nekonin/pipo-nekonin032.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) { return cache.addAll(CORE_ASSETS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== CACHE_NAME; })
          .map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  var isNavigate = req.mode === 'navigate';
  var isHtml = isNavigate || /\.html?$/i.test(url.pathname) || /\/$/.test(url.pathname);
  var isCode = isHtml || /\.(?:js|css|json)$/i.test(url.pathname);

  /* HTML · JS · CSS · JSON = network-first → 성공하면 캐시 갱신, 오프라인/실패 시에만 캐시 폴백
     · cache: 'no-cache' — 호스팅의 HTTP 캐시까지 건너뛰고 서버에 재검증(304/200) */
  if (isCode) {
    event.respondWith(
      fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(function (res) {
        if (res && res.ok && res.type === 'basic') {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return caches.open(CACHE_NAME).then(function (cache) {
          return cache.match(req).then(function (hit) {
            if (hit) return hit;
            return cache.match(req, { ignoreSearch: true }).then(function (hit2) {
              if (hit2) return hit2;
              if (isHtml) return cache.match('./index.html').then(function (idx) { return idx || cache.match('./'); });
              return new Response('', { status: 504, statusText: 'Offline' });
            });
          });
        });
      })
    );
    return;
  }

  /* 이미지 · 폰트 등 정적 자원: 캐시 우선 → 없으면 네트워크 + 캐시 저장 */
  event.respondWith(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.match(req).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          if (res && res.ok && res.type === 'basic') {
            var copy = res.clone();
            cache.put(req, copy);
          }
          return res;
        });
      });
    })
  );
});
