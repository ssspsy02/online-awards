/* ════════════════════════════════════════════════════════════════════════
   🏆 온라인 시상식 무대 — sw.js (오프라인 PWA) v2.7 / cache awards-v10
   · HTML·JS·CSS·JSON 요청은 network-first (오프라인/실패 시에만 캐시 폴백)
     → index.html 은 새 버전인데 app.js/styles.css/i18n.js/online.js 는 옛 캐시가
       섞여 실행되는 '버전 엇갈림' 차단. 등록 시 updateViaCache:'none'.
   · 이미지·폰트만 cache-first
   · v2.2 — 내장 BGM(assets/bgm.m4a)은 pre-cache 에 넣지 않고, SW 가 가로채지도 않음
     (브라우저가 Range 206 온디맨드 스트리밍/HTTP 캐시로 직접 처리 — 초기 로딩 지연 0)
     · 🥁 두구두구 SFX(assets/drumroll.mp3 · 141KB)는 pre-cache 에 포함(오프라인도 재생) · 캐시 우선
     · Range(206) 부분 응답은 cache.put 하지 않음(200 전체 응답만 저장)
   · 모든 경로는 상대 경로('./') — 하위 경로(/online-awards/) 배포에서도 안전
   · v2.3 — 기본 테마 단일 고정 · 로비부터 BGM 자동 시도/🎵 버튼 (오디오 처리 변경 없음)
   · v2.4 — 🏆 상 수령(상 건네기) 효과음 assets/award.mp3 · 113KB pre-cache 포함(캐시 우선) ·
     부사회자 스크린 깜빡임(screenSeq) · PC 다른 창 사용 중 초대 캐릭터 유지(away presence) — 보안 규칙 무변경
   · v2.5 — 동시 채팅 유실 복구 · 다른 방 옛 screenSeq 재입장 게스트 수정 · 감정표현 말풍선 보호 — 보안 규칙 무변경
   · v2.6 — 채팅 50개 핑퐁(무한 재정렬) 수정(원격 순서 기준 · evicted 300 FIFO · 내 메시지만 최대 2회 재전송) — 보안 규칙 무변경
   · v2.7 — 🏆 공동수상: 상 건네기 체크박스 다중 선택 · targetUids/targetNicks · winners 배열 · 공동수상 화면/이름 자동 줄바꿈 — 보안 규칙 무변경
   · index.html 이 ./styles.css?v=2.7 · ./i18n.js?v=2.7 · ./firebase-config.js?v=2.7 ·
     ./online.js?v=2.7 · ./app.js?v=2.7 로 요청 → CORE_ASSETS 도 같은 ?v=2.7 URL 로
     precache, 오프라인 매치는 ignoreSearch 로 안전 폴백
   ════════════════════════════════════════════════════════════════════════ */
var CACHE_VERSION = 'awards-v10';
var CACHE_NAME = 'online-awards-' + CACHE_VERSION;

var CORE_ASSETS = [
  './',
  './index.html',
  './styles.css?v=2.7',
  './i18n.js?v=2.7',
  './firebase-config.js?v=2.7',
  './online.js?v=2.7',
  './app.js?v=2.7',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './assets/drumroll.mp3',
  './assets/award.mp3',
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

  /* v2.2 — 내장 BGM(assets/bgm.m4a) 등 대용량 오디오: Range(206) 응답은 Cache API 에 저장할 수 없고
     초기 pre-cache 대상도 아니므로 SW 가 가로채지 않고 브라우저가 직접 스트리밍/HTTP 캐시
     (작은 SFX assets/drumroll.mp3 · assets/award.mp3 는 pre-cache 후 아래 캐시 우선 경로로 제공) */
  if (/\.(?:m4a|ogg|wav|aac|flac)$/i.test(url.pathname)) return;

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

  /* 이미지 · 폰트 · SFX 등 정적 자원: 캐시 우선 → 없으면 네트워크 + 캐시 저장(200 전체 응답만) */
  event.respondWith(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.match(req).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          if (res && res.status === 200 && res.ok && res.type === 'basic') {
            var copy = res.clone();
            cache.put(req, copy);
          }
          return res;
        });
      });
    })
  );
});
