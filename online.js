/* ════════════════════════════════════════════════════════════════════════
   🏆 온라인 시상식 무대 v2.4 — 무료 Firebase 실시간 온라인 (online.js)
   ------------------------------------------------------------------------
   · 온라인 생카(saengka-online)와 같은 무료 Firebase Spark 프로젝트를 재사용합니다. (0원)
     → 설정 값은 firebase-config.js (window.AWARDS_FIREBASE_CONFIG) — 생카와 동일한 공개 값.
   · Firestore 경로 — 생카(saengka/)와 100% 분리된 awards/ 컬렉션만 사용합니다.
       awards/{roomCode}                    → 방 문서 (kind:'awards', keys:{...}, updatedBy)
       awards/{roomCode}/assets/{assetKey}  → 큰 이미지(data URL) 서브컬렉션 (gift_image · 950KB 안전선)
     · 방 코드 형식: XXXX-XXXX (ABCDEFGHJKMNPQRSTUVWXYZ23456789 — 0·O·1·I·L 제외)
     · 초대 링크 ?awards=XXXX-XXXX 또는 ?room=XXXX-XXXX 로 자동 입장 지원
   · 익명 로그인(Anonymous Auth) · 한 방 최대 10명(MAX_PLAYERS)
   · 실시간 동기화 범위
       ① 접속자 닉네임·아바타·좌표·방향·좌석(seat)·드링크(drink)·말풍선(bubble) — presence 맵
          · 타인 좌표는 앱이 280px/s 로 부드럽게 보간 이동
          · 25초 이상 갱신 없는 유령 자동 정리 (방장이 20초에 한 번만 조용히 삭제)
          · v2.0 — 신선도 판정은 '기기 시계(Date.now() 차이)'가 아니라 '내가 그 접속자의
            값 변화를 마지막으로 목격한 로컬 시각(presenceSeen)' 기준. 휴대폰 시계가
            PC와 25초 이상 어긋나도 서로가 보인다. 내 presence 가 문서에서 사라지면 자동 복구.
       ② 행사 정보·시상 부문·현재 발표 부문·웰컴 기프트(allowGiftDownload 포함)·
          무대 스크린 설정(screen)·MC 명단(mcUids) (keys.meta)
          · v2.4 — meta.screenSeq(화면 전환 단조 증가 순서 번호)도 함께 동기화:
            부사회자(MC)의 낙관적 스크린 전환을 방장의 낡은 스냅샷이 되돌리지 않는다
       ③ 축하 방명록 (keys.guestbook · 무깜빡임 병합 적용)
       ④ 채팅·수상 소감·축하 공지 로그 (keys.chat · 최근 50개 · id 합집합 병합)
       ⑤ 이펙트 이벤트 (keys.fx.<uid> — 접속자마다 자기 슬롯에만 씀)
          · kind:'award'(부문 발표) · 'reaction'(감정표현 8종) · 'throw'(꽃/토마토 던지기)
            · 'give'(MC 상 건네기)
          · v2.0 — 이벤트 유효시간도 원격 ts 대신 로컬 수신 시점 기준(초기 스냅샷은 재생 안 함)
       ⑥ 슬라이드 번호 (keys.meta.screen.slideIndex — 방장·MC가 부분 업데이트로 동기화)
       ⑦ 무대 스크린 이미지 슬라이드 (awards/{code}/assets/slide_0.. — 950KB 안전선)
   · 쓰기 한도 보호 (무료 일일 한도 — 생카와 같은 프로젝트 한도를 함께 씀)
       · 이동 좌표: 변화할 때만 · 최소 2초(2000ms) 간격으로만 전송 · 멈추면 1회 최종 좌표 전송
       · presence 쓰기는 항상 2초 스로틀 · 동일 값이면 쓰지 않음 (heartbeat 12초만 강제 ts 갱신)
       · 메타 700ms · 방명록 400ms 디바운스 · 동일 시그니처면 쓰지 않음
       · visibilitychange(숨김)/pagehide(이탈) 시 내 presence 정리, 다시 보이면 즉시 재전송
   · 안전장치: 모든 요청 15초 타임아웃 · 오프라인/권한 실패/한도 초과(resource-exhausted) 시
     친절 안내 + 로컬 모드 자동 폴백 (앱은 로컬 모드로 100% 계속 동작)
   · v2.4 — presence 유지 시간: 일반 STALE_MS 120초 · 탭이 숨겨진 away 피어는 10분(AWAY_STALE_MS)
     · 탭을 내려도(다른 창 사용) presence 를 지우지 않고 away:true 하트비트를 보낸다
   · 방 코드를 입력하지 않으면 완전 로컬 모드로 100% 동작
   ════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var ROOM_COLLECTION = 'awards';
  var SDK_VERSION = '10.14.1';
  var SDK_BASE = 'https://www.gstatic.com/firebasejs/' + SDK_VERSION + '/';
  var SDK_FILES = ['firebase-app-compat.js', 'firebase-firestore-compat.js', 'firebase-auth-compat.js'];
  var REQ_TIMEOUT_MS = 15000;
  var MAX_PLAYERS = 10;
  var STALE_MS = 120000;             /* v2.4 — 25초→120초: 잠시 말을 멈춘 창·느린 네트워크에서도 상대가 사라지지 않게 */
  var AWAY_STALE_MS = 600000;        /* v2.4 — 탭이 숨겨진(away) 접속자는 10분까지 유지: 다른 창 쓰는 동안 캐릭터가 사라져 보이던 버그 수정 */
  var HEARTBEAT_MS = 12000;
  var POS_DEBOUNCE_MS = 2000;        /* 2초 스로틀 */
  var META_DEBOUNCE_MS = 700;
  var GUEST_DEBOUNCE_MS = 400;
  var CHAT_DEBOUNCE_MS = 350;
  var ASSET_MAX_CHARS = 950000;      /* Firestore 문서 1MB 한도 안전선 (data URL 문자열 길이) */
  var GUEST_MAX = 150;
  var CHAT_MAX = 50;
  var SLIDE_MAX = 15;
  var SCREEN_KINDS = ['title', 'youtube', 'gsheet', 'slides', 'discord'];
  var PRESENCE_RESEND_MIN_MS = 2500;  /* 내 presence 자동 복구 최소 간격 */
  var CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  var CODE_RE = /^[A-Z0-9]{4}-[A-Z0-9]{4}$/;
  var GIFT_ASSET_KEY = 'gift_image';

  var CFG = (window.AWARDS_FIREBASE_CONFIG && typeof window.AWARDS_FIREBASE_CONFIG === 'object') ? window.AWARDS_FIREBASE_CONFIG : {};
  function configReady() {
    return !!(CFG && String(CFG.apiKey || '').trim() && String(CFG.projectId || '').trim() && String(CFG.appId || '').trim());
  }

  var hooks = {};
  var sess = null;
  var sdkPromise = null;
  var fbPromise = null;
  var state = {
    connecting: false,
    error: '',
    errorQuota: false,
    peers: [],
    presenceRaw: {},
    roomMetaRaw: null,
    guestRaw: [],
    chatRaw: [],
    fxRaw: null,
    roomUpdatedBy: '',
    presenceSeen: {},
    assets: {},
    myPresence: null,
    myNick: '',                 /* v2.1 — 내 마지막 유효 닉네임 (빈값·GUEST로 덮어쓰기 방지) */
    nickCache: {},              /* v2.1 — uid별 마지막 유효 닉네임 */
    lastPos: null,
    lastSentPresenceKey: '',
    lastPresenceSentAt: 0,
    silentAuto: false
  };

  /* ── 유틸 ── */
  function T(key, vars) {
    if (hooks.t) { try { return hooks.t(key, vars); } catch (e) {} }
    return key;
  }
  function notify(msg, ms) { if (hooks.toast) { try { hooks.toast(msg, ms); } catch (e) {} } }
  function friendlyKey(key, vars) { var e = new Error(key); e.awardsFriendly = true; e.friendlyKey = key; e.friendlyVars = vars || null; return e; }
  function hashStr(s) {
    s = String(s == null ? '' : s);
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h * 16777619) >>> 0; }
    return ('00000000' + h.toString(16)).slice(-8) + ':' + s.length;
  }
  function safeJsonSig(v) { try { return hashStr(JSON.stringify(v || null)); } catch (e) { return 'err'; } }
  function withTimeout(promise, ms, key) {
    return new Promise(function (resolve, reject) {
      var done = false;
      var timer = setTimeout(function () {
        if (done) return; done = true;
        var e = friendlyKey(key || 'online.errTimeout');
        e.awardsTimeout = true;
        reject(e);
      }, ms || REQ_TIMEOUT_MS);
      Promise.resolve(promise).then(function (v) {
        if (done) return; done = true; clearTimeout(timer); resolve(v);
      }, function (e) {
        if (done) return; done = true; clearTimeout(timer); reject(e);
      });
    });
  }
  function errCodeOf(err) {
    if (!err) return '';
    return String(err.code || (err._delegate && err._delegate.code) || '');
  }
  function isQuotaErr(err) {
    if (!err) return false;
    if (/resource-exhausted/i.test(errCodeOf(err))) return true;
    var msg = (err.message) ? err.message : String(err || '');
    return /resource-exhausted|quota/i.test(msg);
  }
  function errText(err) {
    if (err && err.awardsFriendly && err.friendlyKey) return T(err.friendlyKey, err.friendlyVars);
    if (isQuotaErr(err)) return T('online.errQuota');
    var msg = (err && err.message) ? err.message : String(err || '');
    if (/permission|insufficient|missing or insufficient/i.test(msg)) return T('online.errPermission');
    if (/offline|network|failed to fetch|unavailable|disconnect|timeout|시간/i.test(msg)) return T('online.errOffline');
    if (/auth|anonymous/i.test(msg)) return T('online.errAuth');
    return T('online.errGeneric');
  }
  function setError(msg, quota) { state.error = msg || ''; state.errorQuota = !!(msg && quota); }
  function normalizeCode(raw) {
    var s = String(raw == null ? '' : raw).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (s.length > 8) s = s.slice(0, 8);
    if (s.length > 4) return s.slice(0, 4) + '-' + s.slice(4);
    return s;
  }
  function genRoomCode() {
    function block() {
      var s = '';
      for (var i = 0; i < 4; i++) s += CODE_ALPHABET.charAt(Math.floor(Math.random() * CODE_ALPHABET.length));
      return s;
    }
    return block() + '-' + block();
  }
  function trimChat(list) {
    if (!Array.isArray(list)) return [];
    var out = [];
    list.forEach(function (m) {
      if (!m || typeof m !== 'object' || !m.id || !m.text) return;
      var nk = resolveNick(String(m.uid || ''), m.nick);
      out.push({
        id: String(m.id).slice(0, 64),
        kind: ['say', 'speech', 'award'].indexOf(m.kind) >= 0 ? m.kind : 'say',
        uid: String(m.uid || '').slice(0, 64),
        nick: (nk || String(m.nick || '손님')).slice(0, 16),
        avatar: String(m.avatar || 'nekonin001').slice(0, 24),
        text: String(m.text || '').slice(0, 140),
        ts: Number(m.ts) || 0
      });
    });
    if (out.length > CHAT_MAX) out = out.slice(out.length - CHAT_MAX);
    return out;
  }
  function trimGuestbook(list) {
    if (!Array.isArray(list)) return [];
    var out = [];
    list.forEach(function (g) {
      if (!g || typeof g !== 'object' || !g.text) return;
      out.push({
        id: String(g.id || '').slice(0, 64),
        name: String(g.name || '손님').slice(0, 16),
        avatar: String(g.avatar || 'nekonin001').slice(0, 24),
        text: String(g.text || '').slice(0, 120),
        ts: Number(g.ts) || Date.now()
      });
    });
    out.sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });
    if (out.length > GUEST_MAX) out = out.slice(out.length - GUEST_MAX);
    return out;
  }

  /* ── v2.1 — 닉네임 가드: 빈값·기본값(손님/게스트/GUEST)은 유효 닉네임을 덮지 못한다 ── */
  function isValidNick(n) {
    var s = String(n == null ? '' : n).trim();
    if (!s) return false;
    if (s === '손님' || s === '게스트' || s.toLowerCase() === 'guest') return false;
    return true;
  }
  function resolveNick(uid, incoming) {
    var raw = String(incoming == null ? '' : incoming).trim().slice(0, 16);
    if (isValidNick(raw)) { if (uid) state.nickCache[uid] = raw; return raw; }
    if (uid && state.nickCache[uid]) return state.nickCache[uid];
    return '';
  }

  /* ── 내 상태(payload) ── */
  function currentPresencePayload() {
    var m = {};
    if (hooks.getMe) { try { m = hooks.getMe() || {}; } catch (e) { m = {}; } }
    var drink = null;
    if (m.drink && typeof m.drink === 'object' && m.drink.id) {
      drink = { id: String(m.drink.id).slice(0, 24), pct: Math.max(0, Math.min(100, Math.round(Number(m.drink.pct) || 0))) };
    }
    /* v2.1 — 내 닉네임: 유효한 값이면 기억하고, 빈값·GUEST가 와도 마지막 유효 닉네임을 계속 보낸다 */
    if (isValidNick(m.nick)) state.myNick = String(m.nick).trim().slice(0, 12);
    var nickOut = state.myNick || (isValidNick(m.nick) ? String(m.nick).trim().slice(0, 12) : '') || '손님';
    return {
      nick: nickOut,
      avatar: String(m.avatar || 'nekonin001').slice(0, 24),
      x: Math.round(Number(m.x) || 0),
      y: Math.round(Number(m.y) || 0),
      dir: ['down', 'left', 'right', 'up'].indexOf(m.dir) >= 0 ? m.dir : 'down',
      seat: typeof m.seat === 'string' ? m.seat.slice(0, 8) : '',
      drink: drink,
      bubble: String(m.bubble == null ? '' : m.bubble).slice(0, 60),
      bubbleAt: Number(m.bubbleAt) || 0,
      away: !!document.hidden,           /* v2.4 — 탭이 숨겨진 상태(다른 창/탭 사용 중) 표시 */
      ts: Date.now()
    };
  }
  function presenceKeyOf(p) {
    if (!p) return '';
    return [p.x, p.y, p.dir, p.nick, p.avatar, p.seat, p.drink ? (p.drink.id + ':' + p.drink.pct) : '', p.bubble, p.bubbleAt, p.away ? 1 : 0].join('|');
  }

  /* ── meta 직렬화 / 복원 (data URL 이미지 → assets 서브컬렉션) ── */
  function serializeMeta(meta) {
    meta = meta && typeof meta === 'object' ? meta : {};
    var assets = [];
    var g = (meta.gift && typeof meta.gift === 'object') ? meta.gift : {};
    var giftOut = {
      title: String(g.title || '').slice(0, 60),
      message: String(g.message || '').slice(0, 240),
      allowGiftDownload: !!g.allowGiftDownload,
      image: ''
    };
    var img = typeof g.image === 'string' ? g.image : '';
    if (img.indexOf('data:image/') === 0) {
      if (img.length <= ASSET_MAX_CHARS) {
        assets.push({ key: GIFT_ASSET_KEY, v: img });
        giftOut.image = 'assetref:' + GIFT_ASSET_KEY;
      }
    } else if (img.indexOf('assetref:') === 0) {
      giftOut.image = img;
    }
    var awards = (Array.isArray(meta.awards) ? meta.awards : []).slice(0, 50).map(function (a, i) {
      a = a && typeof a === 'object' ? a : {};
      var cands = (Array.isArray(a.candidates) ? a.candidates : []).slice(0, 12).map(function (x) { return String(x == null ? '' : x).slice(0, 40); }).filter(function (x) { return !!x; });
      return {
        id: String(a.id || ('a' + (i + 1))).slice(0, 40),
        name: String(a.name || '').slice(0, 60),
        winner: String(a.winner || '').slice(0, 60),
        comment: String(a.comment || '').slice(0, 120),
        candidates: cands
      };
    });
    /* v2.0 — 무대 스크린(.screen) + 사회자 명단(.mcUids) + 이미지 슬라이드(assets/slide_N) */
    var sc = (meta.screen && typeof meta.screen === 'object') ? meta.screen : {};
    var slidesIn = Array.isArray(sc.slides) ? sc.slides.slice(0, SLIDE_MAX) : [];
    var slidesOut = [];
    slidesIn.forEach(function (sv) {
      if (typeof sv !== 'string' || !sv) return;
      if (sv.indexOf('data:image/') === 0) {
        if (sv.length <= ASSET_MAX_CHARS) {
          var skey = 'slide_' + slidesOut.length;
          assets.push({ key: skey, v: sv });
          slidesOut.push('assetref:' + skey);
        }
      } else if (sv.indexOf('assetref:') === 0) {
        slidesOut.push(sv);
      }
    });
    var screenOut = {
      kind: SCREEN_KINDS.indexOf(sc.kind) >= 0 ? sc.kind : 'title',
      youtubeUrl: String(sc.youtubeUrl || '').slice(0, 300),
      youtubeId: String(sc.youtubeId || '').slice(0, 32),
      gsheetUrl: String(sc.gsheetUrl || '').slice(0, 400),
      discordUrl: String(sc.discordUrl || '').slice(0, 300),
      slides: slidesOut,
      slideIndex: Math.max(0, Math.min(SLIDE_MAX - 1, Math.round(Number(sc.slideIndex) || 0)))
    };
    var mcUids = (Array.isArray(meta.mcUids) ? meta.mcUids : []).slice(0, 20).map(function (u) { return String(u || '').slice(0, 64); }).filter(function (u) { return !!u; });
    /* v2.1 — 다음 수여/발표·기본 스크린 전까지 스크린에 고정되는 마지막 수상 결과 (keys.meta.result 로 전원·새 접속자 동기화)
       v2.7 — 공동수상: 합성 winner 문자열(최대 200자)과 winners 배열을 그대로 동기화 */
    var resultOut = null;
    if (meta.result && typeof meta.result === 'object') {
      var rAward = String(meta.result.award || '').slice(0, 60);
      var rWinner = String(meta.result.winner || '').slice(0, 200);
      var rWinners = (Array.isArray(meta.result.winners) ? meta.result.winners : []).slice(0, 12).map(function (w) { return String(w == null ? '' : w).trim().slice(0, 40); }).filter(function (w) { return !!w; });
      if (rAward || rWinner) {
        resultOut = {
          kind: meta.result.kind === 'award' ? 'award' : 'give',
          award: rAward,
          winner: rWinner,
          winners: rWinners,
          message: String(meta.result.message || '').slice(0, 120),
          ts: Math.max(0, Math.round(Number(meta.result.ts) || 0))
        };
      }
    }
    /* v2.1 — 두구두구 발표 상태 + 목록 순서 커서 (화면 클릭 순서대로 공개) */
    var announceOut = null;
    if (meta.announce && typeof meta.announce === 'object') {
      var anName = String(meta.announce.name || '').slice(0, 60);
      var anCands = (Array.isArray(meta.announce.candidates) ? meta.announce.candidates : []).slice(0, 12).map(function (x) { return String(x == null ? '' : x).slice(0, 40); }).filter(function (x) { return !!x; });
      if (anName || anCands.length) {
        announceOut = {
          index: Math.max(0, Math.min(999, Math.round(Number(meta.announce.index) || 0))),
          name: anName, candidates: anCands,
          ts: Math.max(0, Math.round(Number(meta.announce.ts) || 0))
        };
      }
    }
    var curIn = Number(meta.cursor);
    var cursorOut = (isFinite(curIn) && curIn >= 0) ? Math.max(0, Math.min(999, Math.round(curIn))) : -1;
    var small = {
      title: String(meta.title || '').slice(0, 60),
      subtitle: String(meta.subtitle || '').slice(0, 120),
      date: String(meta.date || '').slice(0, 40),
      screenLine: String(meta.screenLine || '').slice(0, 80),
      screenMode: meta.screenMode === 'award' ? 'award' : 'main',   /* v2.2 — 'main' = 행사 정보 메인 / 'award' = 발표·수상 화면 (keys.meta 동기화) */
      screenSeq: Math.max(0, Math.round(Number(meta.screenSeq) || 0)), /* v2.4 — 화면 전환 단조 증가 순서 번호 (낡은 스냅샷 무시 기준) */
      currentAward: Math.max(0, Math.min(999, Math.round(Number(meta.currentAward) || 0))),
      awards: awards,
      gift: giftOut,
      screen: screenOut,
      mcUids: mcUids,
      result: resultOut,
      announce: announceOut,
      cursor: cursorOut
    };
    return { small: small, assets: assets };
  }
  function resolveMeta(small, assetMap) {
    var out;
    try { out = JSON.parse(JSON.stringify(small || {})); } catch (e) { out = {}; }
    function res(v) {
      if (typeof v === 'string' && v.indexOf('assetref:') === 0) {
        var k = v.slice(9);
        return (assetMap && typeof assetMap[k] === 'string') ? assetMap[k] : '';
      }
      return v;
    }
    if (out.gift && typeof out.gift === 'object') out.gift.image = res(out.gift.image);
    if (out.screen && typeof out.screen === 'object' && Array.isArray(out.screen.slides)) {
      out.screen.slides = out.screen.slides.map(res);
    }
    return out;
  }
  function assetSig(v) { v = String(v); return hashStr(v.length + ':' + v.slice(0, 32) + v.slice(-32)); }
  function assetKeysOf(small) {
    var keys = [];
    var g = small && small.gift;
    if (g && typeof g.image === 'string' && g.image.indexOf('assetref:') === 0) keys.push(g.image.slice(9));
    var sc = small && small.screen;
    if (sc && Array.isArray(sc.slides)) sc.slides.forEach(function (v) { if (typeof v === 'string' && v.indexOf('assetref:') === 0) keys.push(v.slice(9)); });
    return keys;
  }
  function assetsFingerprint(small) {
    return assetKeysOf(small).map(function (k) {
      var v = state.assets[k];
      return k + '=' + (typeof v === 'string' ? assetSig(v) : '∅');
    }).join(',');
  }
  function metaSig(small) {
    var s = '';
    try { s = JSON.stringify(small || null); } catch (e) { s = 'err'; }
    return hashStr(s + '|' + assetsFingerprint(small));
  }

  /* ── Firebase SDK 불러오기 / 익명 로그인 ── */
  function sdkReady() {
    return !!(window.firebase && typeof window.firebase.initializeApp === 'function' && window.firebase.firestore && window.firebase.auth);
  }
  function loadSdk() {
    if (sdkReady()) return Promise.resolve();
    if (sdkPromise) return sdkPromise;
    sdkPromise = new Promise(function (resolve, reject) {
      var i = 0;
      function next() {
        if (sdkReady()) { resolve(); return; }
        if (i >= SDK_FILES.length) { reject(friendlyKey('online.errOffline')); return; }
        var url = SDK_BASE + SDK_FILES[i++];
        try {
          var s = document.createElement('script');
          s.src = url;
          s.async = false;
          var settled = false;
          var st = setTimeout(function () {
            if (settled) return; settled = true;
            reject(friendlyKey('online.errTimeout'));
          }, REQ_TIMEOUT_MS);
          s.onload = function () { if (settled) return; settled = true; clearTimeout(st); next(); };
          s.onerror = function () { if (settled) return; settled = true; clearTimeout(st); reject(friendlyKey('online.errOffline')); };
          document.head.appendChild(s);
        } catch (e) { reject(e); }
      }
      next();
    });
    sdkPromise.then(null, function () { sdkPromise = null; });
    return sdkPromise;
  }
  function ensureFirebase() {
    if (fbPromise) return fbPromise;
    fbPromise = new Promise(function (resolve, reject) {
      loadSdk().then(function () {
        try {
          var fb = window.firebase;
          if (!fb.apps || !fb.apps.length) fb.initializeApp(CFG);
          var auth = fb.auth();
          var db = fb.firestore();
          var cur = auth.currentUser;
          if (cur && cur.uid) { resolve({ uid: cur.uid, db: db, auth: auth }); return; }
          withTimeout(Promise.resolve(auth.signInAnonymously()), REQ_TIMEOUT_MS, 'online.errTimeout').then(function (cred) {
            var u = (cred && cred.user) || auth.currentUser;
            if (!u || !u.uid) { reject(new Error('anonymous auth failed')); return; }
            resolve({ uid: u.uid, db: db, auth: auth });
          }, reject);
        } catch (e) { reject(e); }
      }, reject);
    });
    fbPromise.then(null, function () { fbPromise = null; });
    return fbPromise;
  }

  /* ── 방 만들기 ── */
  function createRoom() {
    if (state.connecting) return Promise.resolve(false);
    if (!configReady()) { setError(T('online.errNotConfig'), false); renderUI(); return Promise.resolve(false); }
    if (sess && sess.joined) { notify(T('online.joined', { code: sess.code })); return Promise.resolve(true); }
    state.connecting = true; setError(''); renderUI();
    var fbRef = null;
    return ensureFirebase().then(function (fb) {
      fbRef = fb;
      return tryCreateRoom(fb, 0);
    }).then(function (res) {
      state.connecting = false;
      attach(fbRef, res.code, { created: true, pending: res });
      notify(T('online.created', { code: res.code }), 3800);
      return true;
    }).catch(function (err) {
      state.connecting = false;
      var q = isQuotaErr(err);
      setError(errText(err), q); renderUI();
      notify((q ? '' : (T('online.createFail') + ' — ')) + errText(err), 4500);
      return false;
    });
  }
  function tryCreateRoom(fb, attempt) {
    var code = genRoomCode();
    var ref = fb.db.collection(ROOM_COLLECTION).doc(code);
    return withTimeout(ref.get(), REQ_TIMEOUT_MS, 'online.errTimeout').then(function (snap) {
      if (snap && snap.exists) {
        if (attempt < 5) return tryCreateRoom(fb, attempt + 1);
        throw friendlyKey('online.errGeneric');
      }
      var meta = hooks.getMeta ? hooks.getMeta() : {};
      var ser = serializeMeta(meta || {});
      var guest = trimGuestbook(hooks.getGuestbook ? hooks.getGuestbook() : []);
      var my = currentPresencePayload();
      var presence = {}; presence[fb.uid] = my;
      var now = Date.now();
      var keys = { owner: fb.uid, meta: ser.small, guestbook: guest, presence: presence, fx: null, createdAt: now, ver: 1 };
      var data = { kind: 'awards', keys: keys, updatedAt: now, updatedBy: fb.uid };
      return withTimeout(ref.set(data), REQ_TIMEOUT_MS, 'online.errTimeout').then(function () {
        state.myPresence = my;
        state.lastSentPresenceKey = presenceKeyOf(my);
        state.lastPresenceSentAt = Date.now();
        return uploadAssetList(ref.collection('assets'), fb.uid, ser.assets).then(function (uploaded) {
          return { code: code, metaSig: metaSig(ser.small), uploadedSig: uploaded };
        });
      });
    });
  }
  function uploadAssetList(assetsCol, uid, assets) {
    var uploaded = {};
    var chain = Promise.resolve();
    (assets || []).forEach(function (a) {
      chain = chain.then(function () {
        return withTimeout(
          assetsCol.doc(a.key).set({ k: a.key, v: a.v, t: Date.now(), by: uid }),
          REQ_TIMEOUT_MS, 'online.errTimeout'
        ).then(function () { uploaded[a.key] = assetSig(a.v); });
      });
    });
    return chain.then(function () { return uploaded; });
  }

  /* ── 방 입장 ── */
  function joinRoom(rawCode, opts) {
    opts = opts || {};
    var auto = !!opts.auto;
    var code = normalizeCode(rawCode);
    if (!CODE_RE.test(code)) {
      setError(T('online.errBadCode'), false);
      renderUI();
      if (!auto) notify(T('online.errBadCode'));
      return Promise.resolve(false);
    }
    if (state.connecting) return Promise.resolve(false);
    if (sess && sess.joined && sess.code === code) { if (!auto) notify(T('online.joined', { code: code })); return Promise.resolve(true); }
    if (!configReady()) { setError(T('online.errNotConfig'), false); renderUI(); return Promise.resolve(false); }
    state.connecting = true; setError(''); renderUI();
    var fbRef = null;
    return ensureFirebase().then(function (fb) {
      fbRef = fb;
      var ref = fb.db.collection(ROOM_COLLECTION).doc(code);
      return withTimeout(ref.get(), REQ_TIMEOUT_MS, 'online.errTimeout').then(function (snap) {
        if (!snap || !snap.exists) throw friendlyKey('online.errNotFound');
        var data = snap.data() || {};
        if (data.kind && data.kind !== 'awards') throw friendlyKey('online.errWrongKind');
        var pres = (data.keys && data.keys.presence && typeof data.keys.presence === 'object') ? data.keys.presence : {};
        var now = Date.now();
        var active = 0;
        Object.keys(pres).forEach(function (u) {
          if (u === fb.uid) return;
          if (pres[u] && (now - (Number(pres[u].ts) || 0)) <= STALE_MS) active++;
        });
        if (active >= MAX_PLAYERS) throw friendlyKey('online.errFull');
        state.connecting = false;
        attach(fb, code, { created: false });
        notify((auto ? T('online.autoJoined', { code: code }) : T('online.joined', { code: code })), 3600);
        return true;
      });
    }).catch(function (err) {
      state.connecting = false;
      var q = isQuotaErr(err);
      setError(errText(err), q); renderUI();
      notify((q ? '' : ((auto ? T('online.autoJoinFail') : T('online.joinFail')) + ' — ')) + errText(err), 4500);
      return false;
    });
  }

  /* ── 세션 연결/해제 ── */
  function attach(fb, code, opts) {
    detachSession(true);
    var roomRef = fb.db.collection(ROOM_COLLECTION).doc(code);
    sess = {
      uid: fb.uid, db: fb.db, code: code, roomRef: roomRef,
      assetsCol: roomRef.collection('assets'),
      unsubs: [], joined: true, owner: '', listenFail: 0,
      lastMetaSig: '', lastGuestSig: '', lastChatSig: '',
      fxSeen: {}, fxInitDone: false, lastAdoptedSlide: -1,
      metaTimer: null, guestTimer: null, posTimer: null, heartbeat: null,
      chatTimer: null, pendingChat: null,
      pendingMeta: null, pendingGuest: null, lastPruneAt: 0, applyTimer: null,
      uploadedSig: {}, creating: !!(opts && opts.created)
    };
    if (opts && opts.created && opts.pending) {
      sess.lastMetaSig = opts.pending.metaSig;
      sess.uploadedSig = opts.pending.uploadedSig || {};
      sess.owner = fb.uid;
    }
    state.assets = {};
    state.peers = [];
    state.roomMetaRaw = null; state.guestRaw = []; state.chatRaw = []; state.fxRaw = null; state.presenceRaw = {};
    state.presenceSeen = {}; state.roomUpdatedBy = '';
    state.myPresence = currentPresencePayload();
    try {
      sess.unsubs.push(sess.roomRef.onSnapshot(onRoomSnap, onListenErr));
      sess.unsubs.push(sess.assetsCol.onSnapshot(onAssetsSnap, onListenErr));
    } catch (e) { failHard(e); return; }
    sendPresenceNow(true);
    if (sess.heartbeat) clearInterval(sess.heartbeat);
    sess.heartbeat = setInterval(function () {
      if (!sess || !sess.joined) return;
      /* v2.4 — 창을 내려도(다른 창·탭 사용) 하트비트를 계속 보낸다 (away:true 포함).
         브라우저가 탭을 스로틀해 1분에 1회 정도로 늦춰도, 숨긴 순간 1회 보내 둔 away 하트비트가
         10분까지 유효하므로 상대 화면에서 사라지지 않는다. */
      sendPresenceNow(true);   /* heartbeat: ts 갱신 (12초) */
    }, HEARTBEAT_MS);
    renderUI();
  }
  function detachSession(keepState) {
    if (!sess) return;
    try { sess.unsubs.forEach(function (u) { try { u(); } catch (e) {} }); } catch (e) {}
    if (sess.heartbeat) clearInterval(sess.heartbeat);
    ['metaTimer', 'guestTimer', 'posTimer', 'applyTimer', 'chatTimer'].forEach(function (k) { if (sess[k]) { clearTimeout(sess[k]); sess[k] = null; } });
    sess = null;
    if (!keepState) {
      state.peers = []; state.presenceRaw = {}; state.presenceSeen = {}; state.roomMetaRaw = null; state.guestRaw = []; state.chatRaw = []; state.fxRaw = null; state.assets = {}; state.roomUpdatedBy = '';
      state.lastSentPresenceKey = '';
      state.lastPresenceSentAt = 0;
    }
  }
  function failHard(err) {
    var msg = errText(err);
    var q = isQuotaErr(err) || /errQuota|한도|quota/i.test(String(err && (err.friendlyKey || err.message) || ''));
    detachSession(false);
    state.connecting = false;
    setError(msg, q);
    renderUI();
    if (hooks.onPeers) { try { hooks.onPeers([]); } catch (e) {} }
    if (!state.silentAuto) notify(msg, 4800);
    state.silentAuto = false;
  }
  function leaveRoom(silent) {
    var was = sess;
    if (was && was.joined) { try { removePresence(); } catch (e) {} }
    detachSession(false);
    state.connecting = false;
    setError('');
    if (hooks.onPeers) { try { hooks.onPeers([]); } catch (e) {} }
    renderUI();
    if (!silent) notify(T('online.left'));
  }

  /* ── 스냅샷 수신 ── */
  function onRoomSnap(snap) {
    if (!sess) return;
    if (!snap || !snap.exists) { failHard(friendlyKey('online.errNotFound')); return; }
    var data = snap.data() || {};
    if (data.kind && data.kind !== 'awards') { failHard(friendlyKey('online.errWrongKind')); return; }
    var keys = (data.keys && typeof data.keys === 'object') ? data.keys : {};
    if (keys.owner) sess.owner = String(keys.owner);
    if (sess.creating && !keys.owner) sess.owner = sess.uid;
    state.roomMetaRaw = (keys.meta && typeof keys.meta === 'object') ? keys.meta : state.roomMetaRaw;
    state.roomUpdatedBy = data.updatedBy ? String(data.updatedBy) : '';
    state.guestRaw = Array.isArray(keys.guestbook) ? keys.guestbook : [];
    state.chatRaw = trimChat(keys.chat || []);
    state.presenceRaw = (keys.presence && typeof keys.presence === 'object') ? keys.presence : {};
    state.fxRaw = (keys.fx && typeof keys.fx === 'object') ? keys.fx : null;
    sess.listenFail = 0;
    scheduleApply();
    updatePeersFromPresence();
    renderUI();
  }
  function onAssetsSnap(snap) {
    if (!sess) return;
    var map = {};
    try {
      snap.forEach(function (doc) {
        var d = doc.data() || {};
        if (typeof d.v === 'string') map[doc.id] = d.v;
      });
    } catch (e) {}
    state.assets = map;
    scheduleApply();
  }
  function onListenErr(err) {
    if (!sess) return;
    if (isQuotaErr(err)) { failHard(err); return; }
    var msg = (err && err.message) ? err.message : String(err || '');
    if (/permission|insufficient/i.test(msg)) { failHard(err); return; }
    sess.listenFail++;
    if (sess.listenFail >= 3) { failHard(err); return; }
    setError(T('online.status.connecting'), false);
    renderUI();
    var s = sess;
    setTimeout(function () {
      if (!sess || sess !== s) return;
      try {
        s.unsubs.forEach(function (u) { try { u(); } catch (e) {} });
        s.unsubs = [];
        s.unsubs.push(s.roomRef.onSnapshot(onRoomSnap, onListenErr));
        s.unsubs.push(s.assetsCol.onSnapshot(onAssetsSnap, onListenErr));
      } catch (e) {}
    }, 3000);
  }
  function scheduleApply() {
    if (!sess) return;
    if (sess.applyTimer) return;
    sess.applyTimer = setTimeout(function () {
      if (!sess) return;
      sess.applyTimer = null;
      applyRemote();
    }, 80);
  }
  function applyRemote() {
    if (!sess) return;
    /* ① 행사 정보·시상 부문·현재 발표 부문·웰컴 기프트
       · 방장(owner)은 로컬 메타가 원본 — 늦게 도착한 과거 스냅샷으로 로컬 편집이 되돌아가지 않게 건너뛴다.
       · 게스트만 원격 메타를 적용. */
    if (state.roomMetaRaw && !isHostOrOpen()) {
      var sig = metaSig(state.roomMetaRaw);
      if (sig !== sess.lastMetaSig) {
        sess.lastMetaSig = sig;
        var resolved = resolveMeta(state.roomMetaRaw, state.assets);
        try { if (hooks.applyMeta) hooks.applyMeta(resolved); } catch (e) { console.warn('[awards-online] applyMeta', e); }
      }
    }
    /* ② 방명록 */
    var gsig = safeJsonSig(state.guestRaw);
    if (gsig !== sess.lastGuestSig) {
      sess.lastGuestSig = gsig;
      try { if (hooks.applyGuestbook) hooks.applyGuestbook(trimGuestbook(state.guestRaw || [])); } catch (e) { console.warn('[awards-online] applyGuestbook', e); }
    }
    /* ③ 이펙트 이벤트 (keys.fx.<uid> — 접속자별 슬롯)
       · 원격 ts 유효시간 비교를 쓰지 않는다(기기 시계 오차로 휴대폰에서 통째로 무시되던 문제).
       · 첫 스냅샷에 이미 있던 이벤트는 재생하지 않고 '본 것'으로만 표시,
         그 뒤 새 id 가 들어오면 로컬 수신 즉시 실행한다. */
    var fxMap = (state.fxRaw && typeof state.fxRaw === 'object') ? state.fxRaw : {};
    var firstFx = !sess.fxInitDone;
    Object.keys(fxMap).forEach(function (u) {
      var f = fxMap[u];
      if (!f || typeof f !== 'object' || !f.id) return;
      var fid = String(f.id);
      if (firstFx) { sess.fxSeen[u] = fid; return; }
      if (sess.fxSeen[u] !== fid) {
        sess.fxSeen[u] = fid;
        var out = {};
        for (var k in f) if (Object.prototype.hasOwnProperty.call(f, k)) out[k] = f[k];
        out.id = fid; out._by = u;
        try { if (hooks.applyFx) hooks.applyFx(out); } catch (e) { console.warn('[awards-online] applyFx', e); }
      }
    });
    if (firstFx) sess.fxInitDone = true;
    /* ④ 채팅·수상 소감·축하 공지 로그 (keys.chat) */
    var csig = safeJsonSig(state.chatRaw);
    if (csig !== sess.lastChatSig) {
      sess.lastChatSig = csig;
      try { if (hooks.applyChat) hooks.applyChat(trimChat(state.chatRaw)); } catch (e) { console.warn('[awards-online] applyChat', e); }
    }
    /* ⑤ 방장(호스트)도 MC 가 바꾼 슬라이드 번호를 채택 (keys.meta.screen.slideIndex 부분 업데이트) */
    if (isHostOrOpen() && sess.uid && state.roomUpdatedBy && state.roomUpdatedBy !== sess.uid && state.roomMetaRaw && state.roomMetaRaw.screen) {
      var rs = Math.max(0, Math.round(Number(state.roomMetaRaw.screen.slideIndex) || 0));
      if (rs !== sess.lastAdoptedSlide) {
        sess.lastAdoptedSlide = rs;
        try { if (hooks.applySlide) hooks.applySlide(rs); } catch (e) { console.warn('[awards-online] applySlide', e); }
      }
    }
  }

  /* ── 호스트 설정(meta) 쓰기 ── */
  function isHostOrOpen() { return !!(sess && sess.joined && (!sess.owner || sess.owner === sess.uid)); }
  function pushMeta(meta) {
    if (!sess || !sess.joined || !meta) return;
    if (!isHostOrOpen()) return;
    sess.pendingMeta = meta;
    if (sess.metaTimer) clearTimeout(sess.metaTimer);
    sess.metaTimer = setTimeout(function () {
      if (!sess) return;
      sess.metaTimer = null;
      flushMeta();
    }, META_DEBOUNCE_MS);
  }
  function flushMeta() {
    if (!sess || !sess.joined || !sess.pendingMeta) return;
    var meta = sess.pendingMeta; sess.pendingMeta = null;
    var ser = serializeMeta(meta);
    if (sess && ser.small && ser.small.screen) sess.lastAdoptedSlide = Math.max(0, Math.round(Number(ser.small.screen.slideIndex) || 0));
    var sig = hashStr(JSON.stringify(ser.small) + '|' + assetsFingerprintWith(ser.small, ser.assets));
    if (sig === sess.lastMetaSig) return;
    var s = sess;
    var toUpload = ser.assets.filter(function (a) { return s.uploadedSig[a.key] !== assetSig(a.v); });
    s.lastMetaSig = sig;
    var chain = Promise.resolve();
    toUpload.forEach(function (a) {
      chain = chain.then(function () {
        if (!sess || sess !== s) throw friendlyKey('online.errGeneric');
        return withTimeout(s.assetsCol.doc(a.key).set({ k: a.key, v: a.v, t: Date.now(), by: s.uid }), REQ_TIMEOUT_MS, 'online.errTimeout')
          .then(function () { s.uploadedSig[a.key] = assetSig(a.v); });
      });
    });
    chain.then(function () {
      if (!sess || sess !== s) return;
      return withTimeout(s.roomRef.update({ 'keys.meta': ser.small, updatedBy: s.uid, updatedAt: Date.now() }), REQ_TIMEOUT_MS, 'online.errTimeout');
    }).catch(function (err) {
      if (sess !== s) return;
      s.lastMetaSig = '';
      if (isQuotaErr(err)) { failHard(err); return; }
      setError(errText(err), false); renderUI();
      notify(T('online.sendFail') + ' — ' + errText(err), 3800);
    });
  }
  function assetsFingerprintWith(small, assets) {
    if (small && small.gift && typeof small.gift.image === 'string' && small.gift.image.indexOf('assetref:') === 0) {
      var k = small.gift.image.slice(9);
      var hit = (assets || []).filter(function (a) { return a.key === k; })[0];
      if (hit) return k + '=' + assetSig(hit.v);
      var cur = state.assets[k];
      return k + '=' + (typeof cur === 'string' ? assetSig(cur) : '∅');
    }
    return '';
  }

  /* ── 방명록 쓰기 ── */
  function pushGuestbook(list) {
    if (!sess || !sess.joined) return;
    sess.pendingGuest = trimGuestbook(list);
    if (sess.guestTimer) clearTimeout(sess.guestTimer);
    sess.guestTimer = setTimeout(function () {
      if (!sess) return;
      sess.guestTimer = null;
      var g = sess.pendingGuest; sess.pendingGuest = null;
      var sig = safeJsonSig(g);
      if (sig === sess.lastGuestSig) return;
      var s = sess;
      s.lastGuestSig = sig;
      withTimeout(s.roomRef.update({ 'keys.guestbook': g, updatedBy: s.uid, updatedAt: Date.now() }), REQ_TIMEOUT_MS, 'online.errTimeout')
        .catch(function (err) {
          if (sess !== s) return;
          s.lastGuestSig = '';
          if (isQuotaErr(err)) { failHard(err); return; }
          setError(errText(err), false); renderUI();
          notify(T('online.sendFail') + ' — ' + errText(err), 3800);
        });
    }, GUEST_DEBOUNCE_MS);
  }

  /* ── 이펙트 이벤트 (keys.fx.<uid> — 내 슬롯에만 씀: 동시 반응·던지기가 서로 덮어쓰지 않음) ── */
  function triggerFx(fx) {
    if (!sess || !sess.joined || !fx) return;
    var s = sess;
    var patch = {};
    patch['keys.fx.' + s.uid] = fx;
    patch.updatedBy = s.uid; patch.updatedAt = Date.now();
    if (fx.id) sess.fxSeen[s.uid] = String(fx.id);
    withTimeout(s.roomRef.update(patch), REQ_TIMEOUT_MS, 'online.errTimeout')
      .catch(function (err) {
        if (sess !== s) return;
        if (isQuotaErr(err)) { failHard(err); return; }
        setError(errText(err), false); renderUI();
      });
  }

  /* ── 채팅 로그 쓰기 (keys.chat · 350ms 디바운스 · id 기준 합집합은 앱이 처리) ── */
  function pushChat(list) {
    if (!sess || !sess.joined) return;
    sess.pendingChat = trimChat(list);
    if (sess.chatTimer) clearTimeout(sess.chatTimer);
    sess.chatTimer = setTimeout(function () {
      if (!sess) return;
      sess.chatTimer = null;
      var arr = sess.pendingChat; sess.pendingChat = null;
      var sig = safeJsonSig(arr);
      if (sig === sess.lastChatSig) return;
      var s = sess;
      s.lastChatSig = sig;
      withTimeout(s.roomRef.update({ 'keys.chat': arr, updatedBy: s.uid, updatedAt: Date.now() }), REQ_TIMEOUT_MS, 'online.errTimeout')
        .catch(function (err) {
          if (sess !== s) return;
          s.lastChatSig = '';
          if (isQuotaErr(err)) { failHard(err); return; }
          setError(errText(err), false); renderUI();
          notify(T('online.sendFail') + ' — ' + errText(err), 3800);
        });
    }, CHAT_DEBOUNCE_MS);
  }

  /* ── 슬라이드 번호 동기화 (방장·MC 전용 · keys.meta.screen.slideIndex 부분 업데이트) ── */
  function setSlideIndex(n) {
    if (!sess || !sess.joined) return;
    var idx = Math.max(0, Math.min(SLIDE_MAX - 1, Math.round(Number(n) || 0)));
    var mc = (state.roomMetaRaw && Array.isArray(state.roomMetaRaw.mcUids)) ? state.roomMetaRaw.mcUids : [];
    if (!isHostOrOpen() && mc.indexOf(sess.uid) < 0) return;
    /* v2.1 — 내가 바꾼 슬라이드 번호를 '마지막 채택값'으로 기억: 방장이 직접 넘긴 뒤 MC가 같은 번호로 돌려도 채택되게 */
    sess.lastAdoptedSlide = idx;
    var s = sess;
    withTimeout(s.roomRef.update({ 'keys.meta.screen.slideIndex': idx, updatedBy: s.uid, updatedAt: Date.now() }), REQ_TIMEOUT_MS, 'online.errTimeout')
      .catch(function (err) {
        if (sess !== s) return;
        if (isQuotaErr(err)) { failHard(err); return; }
        setError(errText(err), false); renderUI();
      });
  }

  /* ── 접속자 presence ── */
  function sendPresenceNow(force) {
    if (!sess || !sess.joined) return;
    var payload = currentPresencePayload();
    state.myPresence = payload;
    var key = presenceKeyOf(payload);
    if (!force && key === state.lastSentPresenceKey) return;
    state.lastSentPresenceKey = key;
    state.lastPresenceSentAt = Date.now();
    var patch = {};
    patch['keys.presence.' + sess.uid] = payload;
    patch.updatedBy = sess.uid;
    patch.updatedAt = payload.ts;
    var s = sess;
    withTimeout(s.roomRef.update(patch), REQ_TIMEOUT_MS, 'online.errTimeout')
      .catch(function (err) {
        if (sess !== s) return;
        state.lastSentPresenceKey = '';
        var msg = (err && err.message) ? err.message : String(err || '');
        if (/permission|insufficient/i.test(msg) || isQuotaErr(err)) { failHard(err); return; }
        setError(errText(err), false); renderUI();
      });
  }
  function removePresence() {
    if (!sess) return;
    var s = sess;
    try {
      if (!window.firebase || !window.firebase.firestore || !window.firebase.firestore.FieldValue) return;
      var patch = {};
      patch['keys.presence.' + s.uid] = window.firebase.firestore.FieldValue.delete();
      patch.updatedBy = s.uid;
      patch.updatedAt = Date.now();
      s.roomRef.update(patch).catch(function () {});
    } catch (e) {}
  }
  /* 이동 좌표: 변화할 때만 · 2초 스로틀 · 정지 후 1회 최종 좌표 전송 */
  function updatePos(x, y, dir) {
    var nx = Number(x) || 0, ny = Number(y) || 0;
    var nd = (dir === 'left' || dir === 'right' || dir === 'up' || dir === 'down') ? dir : 'down';
    var prev = state.lastPos;
    state.lastPos = { x: nx, y: ny, dir: nd };
    if (!sess || !sess.joined) return;
    if (prev && Math.abs(prev.x - nx) < 1 && Math.abs(prev.y - ny) < 1 && prev.dir === nd) return;
    state.lastSentPos = state.lastSentPos || null;
    schedulePosFlush();
  }
  function schedulePosFlush() {
    if (!sess || !sess.joined) return;
    if (sess.posTimer) return;
    var wait = Math.max(0, POS_DEBOUNCE_MS - (Date.now() - (state.lastPresenceSentAt || 0)));
    sess.posTimer = setTimeout(function () {
      if (!sess) return;
      sess.posTimer = null;
      var payload = currentPresencePayload();
      var key = presenceKeyOf(payload);
      if (key !== state.lastSentPresenceKey) sendPresenceNow(false);
      /* 타이머가 도는 동안 또 움직였다면 다음 2초 창을 예약 (꼬리 전송) */
      if (sess && !sess.posTimer) {
        var nowKey = presenceKeyOf(currentPresencePayload());
        if (nowKey !== state.lastSentPresenceKey) schedulePosFlush();
      }
    }, wait);
  }
  /* 상태 변경(말풍선·드링크·좌석·닉네임) 알림 — 2초 스로틀을 깨지 않고 예약 */
  function requestPresence() {
    if (!sess || !sess.joined) return;
    if (sess.posTimer) return;
    var wait = Math.max(0, POS_DEBOUNCE_MS - (Date.now() - (state.lastPresenceSentAt || 0)));
    sess.posTimer = setTimeout(function () {
      if (!sess) return;
      sess.posTimer = null;
      var key = presenceKeyOf(currentPresencePayload());
      if (key !== state.lastSentPresenceKey) sendPresenceNow(false);
    }, wait);
  }
  function refreshMe() { requestPresence(); }
  /* v2.0 — 신선도 판정은 '원격 ts 와 내 Date.now() 의 차이'가 아니라
     '그 접속자의 presence 값이 마지막으로 바뀐 걸 내가 목격한 로컬 시각(presenceSeen.at)' 기준.
     → 휴대폰 시계가 PC와 25초 이상 어긋나도(앞서든 뒤서든) 상대가 사라지지 않는다. */
  function presenceEntrySig(p) {
    try {
      return JSON.stringify([p.nick, p.avatar, p.x, p.y, p.dir, p.seat, p.drink && p.drink.id, p.drink && p.drink.pct, p.bubble, p.bubbleAt, p.away ? 1 : 0, p.ts]);
    } catch (e) { return 'e'; }
  }
  function updatePeersFromPresence() {
    var now = Date.now();
    var pres = state.presenceRaw || {};
    var meUid = sess ? sess.uid : '';
    var list = [];
    var stale = [];
    var seen = state.presenceSeen;
    Object.keys(seen).forEach(function (u) { if (!pres[u]) delete seen[u]; });
    Object.keys(pres).forEach(function (uid) {
      var p = pres[uid];
      if (!p || typeof p !== 'object') return;
      var ts = Number(p.ts) || 0;
      var sig = presenceEntrySig(p);
      var rec = seen[uid];
      if (!rec || rec.sig !== sig) { rec = seen[uid] = { sig: sig, at: now }; }
      /* v2.4 — 탭을 내려 둔(away) 접속자는 10분, 일반 접속자는 120초까지 유령으로 본다.
         다른 창을 쓰는 동안 브라우저가 타이머를 늦추거나 멈춤해도 캐릭터가 사라져 보이지 않는다.
         (presenceSeen=내가 목격한 로컬 시각 기준은 그대로 유지 → 기기 시계 오차 방어도 그대로) */
      var limit = p.away ? AWAY_STALE_MS : STALE_MS;
      if (now - rec.at > limit) { if (uid !== meUid) stale.push(uid); return; }
      if (uid === meUid) return;
      var drink = null;
      if (p.drink && typeof p.drink === 'object' && p.drink.id) {
        drink = { id: String(p.drink.id).slice(0, 24), pct: Math.max(0, Math.min(100, Math.round(Number(p.drink.pct) || 0))) };
      }
      /* v2.1 — 받은 닉네임이 비었거나 기본값이면 uid 캐시의 마지막 유효 닉네임을 유지 */
      var pnick = resolveNick(uid, p.nick) || '손님';
      list.push({
        uid: uid,
        nick: pnick.slice(0, 12),
        avatar: String(p.avatar || 'nekonin001').slice(0, 24),
        x: Number(p.x) || 0, y: Number(p.y) || 0,
        dir: ['down', 'left', 'right', 'up'].indexOf(p.dir) >= 0 ? p.dir : 'down',
        seat: typeof p.seat === 'string' ? p.seat.slice(0, 8) : '',
        drink: drink,
        bubble: String(p.bubble == null ? '' : p.bubble).slice(0, 60),
        bubbleAt: Number(p.bubbleAt) || 0,
        away: !!p.away,
        ts: ts, seenAt: rec.at, isMe: false
      });
    });
    list.sort(function (a, b) { return (b.seenAt || 0) - (a.seenAt || 0); });
    if (list.length > MAX_PLAYERS - 1) list = list.slice(0, MAX_PLAYERS - 1);
    state.peers = list;
    if (hooks.onPeers) { try { hooks.onPeers(list); } catch (e) {} }
    /* 자가 복구: 내 presence 가 방 문서에서 사라졌으면(다른 기기의 시계 오차로 정리됐거나 숨김 처리 등)
       곧바로 다시 올린다. 쓰기 폭주를 막기 위해 최소 2.5초 간격.
       v2.1 — 탭이 숨겨진 동안에는 재전송하지 않는다 (visibilitychange 와 충돌해 반복 쓰기·닉네임 깜박임 방지) */
    if (sess && sess.joined && meUid && !pres[meUid] && !document.hidden) {
      if (Date.now() - (state.lastPresenceSentAt || 0) > PRESENCE_RESEND_MIN_MS) sendPresenceNow(true);
    }
    /* 25초 이상 갱신 없는 유령 접속자 자동 정리 — 방장이 20초에 한 번만 조용히 삭제 */
    if (sess && sess.joined && sess.owner === sess.uid && stale.length && (Date.now() - sess.lastPruneAt) > 20000 &&
        window.firebase && window.firebase.firestore && window.firebase.firestore.FieldValue) {
      sess.lastPruneAt = Date.now();
      var patch = {};
      patch.updatedBy = sess.uid; patch.updatedAt = Date.now();
      stale.forEach(function (u) { patch['keys.presence.' + u] = window.firebase.firestore.FieldValue.delete(); });
      sess.roomRef.update(patch).catch(function () {});
    }
  }

  /* ── 상태/공개 API ── */
  function isJoined() { return !!(sess && sess.joined); }
  function isOwner() { return !!(sess && sess.joined && (!sess.owner || sess.owner === sess.uid)); }
  function getPeers() { return state.peers.slice(); }
  function getStatus() {
    return {
      joined: isJoined(),
      code: sess ? sess.code : '',
      owner: sess ? sess.owner : '',
      uid: sess ? sess.uid : '',
      updatedBy: state.roomUpdatedBy || '',
      connecting: state.connecting,
      error: state.error,
      errorQuota: !!state.errorQuota,
      peers: state.peers.slice(),
      max: MAX_PLAYERS,
      staleMs: STALE_MS,
      awayStaleMs: AWAY_STALE_MS,
      isOwner: isOwner()
    };
  }
  function shareLink() {
    if (!sess) return '';
    var base = location.origin + location.pathname;
    return base + '?awards=' + encodeURIComponent(sess.code);
  }
  function renderUI() { try { if (hooks.onStatus) hooks.onStatus(getStatus()); } catch (e) {} }
  function bindGlobal() {
    document.addEventListener('visibilitychange', function () {
      if (!sess || !sess.joined) return;
      if (document.hidden) {
        if (sess.posTimer) { clearTimeout(sess.posTimer); sess.posTimer = null; }
        /* v2.1 — 창을 내려도 presence 를 지우지 않는다: 다른 화면에서 그 사람이 사라지거나
           닉네임이 '손님/GUEST'로 떨어지지 않게 유지 (pagehide/명시적 퇴장 때만 삭제)
           v2.4 — 숨긴 시점에 away:true 로 마지막 하트비트 1회 전송 (이후 10분간 상대 화면에 유지) */
        sendPresenceNow(true);
      } else {
        sendPresenceNow(true);
      }
    });
    window.addEventListener('pagehide', function () { if (sess && sess.joined) removePresence(); });
    window.addEventListener('pageshow', function (e) { if (e && e.persisted && sess && sess.joined) sendPresenceNow(true); });
    window.addEventListener('focus', function () {
      if (!sess || !sess.joined || document.hidden) return;
      if (Date.now() - (state.lastPresenceSentAt || 0) > 3000) sendPresenceNow(true);
    });
    window.addEventListener('online', function () { if (sess && sess.joined && !document.hidden) sendPresenceNow(true); });
  }
  var bound = false;
  function init(h) {
    hooks = h || {};
    if (!bound) { bound = true; bindGlobal(); }
    renderUI();
  }
  function boot() {
    var code = '';
    try {
      var sp = new URLSearchParams(location.search);
      code = sp.get('awards') || sp.get('room') || '';
    } catch (e) {
      var m = /[?&](?:awards|room)=([^&#]+)/.exec(location.search || '');
      if (m) code = decodeURIComponent(m[1]);
    }
    code = normalizeCode(code);
    if (code && CODE_RE.test(code)) {
      state.silentAuto = true;
      joinRoom(code, { auto: true }).then(function () { state.silentAuto = false; });
    }
    renderUI();
  }

  window.AwardsOnline = {
    MAX_PLAYERS: MAX_PLAYERS,
    POS_DEBOUNCE_MS: POS_DEBOUNCE_MS,
    STALE_MS: STALE_MS,
    AWAY_STALE_MS: AWAY_STALE_MS,
    ROOM_COLLECTION: ROOM_COLLECTION,
    init: init,
    boot: boot,
    createRoom: createRoom,
    joinRoom: joinRoom,
    leaveRoom: leaveRoom,
    pushMeta: pushMeta,
    pushGuestbook: pushGuestbook,
    pushChat: pushChat,
    triggerFx: triggerFx,
    setSlideIndex: setSlideIndex,
    updatePos: updatePos,
    refreshMe: refreshMe,
    requestPresence: requestPresence,
    isConnected: isJoined,
    isOwner: isOwner,
    getPeers: getPeers,
    getStatus: getStatus,
    shareLink: shareLink,
    normalizeCode: normalizeCode,
    /* 테스트용 내부 훅 */
    _state: state,
    _serializeMeta: serializeMeta,
    _resolveMeta: resolveMeta
  };
})();
