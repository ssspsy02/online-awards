/* ════════════════════════════════════════════════════════════════════════
   🏆 온라인 시상식 무대 v1.1 — app.js
   · 로비(아치·레드카펫·전구) → 시상식 무대 & 관객석 탑다운 도트 맵
   · 무대(커튼·대형 스크린·스포트라이트·연단·트로피) · 레드카펫 · 관객석 16석
   · 웰컴 드링크 바 · 웰컴 기프트 데스크 · 포토월 · 축하 방명록 · VIP 초대권
   · 주최자 관리(행사 정보·시상 부문·웰컴 기프트·데이터) · 3테마 · 4언어 UI
   · 실시간 온라인(online.js · awards/{roomCode}) 훅 연결
   · 모든 배경·무대·커튼·의자·소품·UI는 Canvas/CSS 코드로 직접 그림 (AI 이미지 0)
   ════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ────────────────────────────── 기본 상수 ────────────────────────────── */
  var W = 960, H = 1280;
  var VERSION = '1.1';
  var LS = {
    meta: 'awards_v1_meta',
    profile: 'awards_v1_profile',
    guestbook: 'awards_v1_guestbook',
    theme: 'awards_v1_theme',
    lang: 'awards_v1_lang',
    claimed: 'awards_v1_gift_claimed'
  };
  var THEME_IDS = ['royal', 'velvet', 'midnight'];
  var THEME_ICON = { royal: '✨', velvet: '🍷', midnight: '🌌' };
  var LANG_IDS = ['ko', 'en', 'ja', 'zh'];
  var LANG_FLAG = { ko: '🇰🇷', en: '🇺🇸', ja: '🇯🇵', zh: '🇨🇳' };
  var DIR_ROW = { down: 0, left: 1, right: 2, up: 3 };
  var PLAYER_SPEED = 240;      /* px/s — 쾌적한 이동 속도 */
  var PEER_SPEED = 280;        /* px/s — 타인 위치 보간 이동 속도 */
  var PLAYER_R = 12;
  var SWAY_AMP = 0.04;         /* ±0.04rad 부드러운 걷기 흔들림 */
  var INTERACT_REACH = 66;
  var SPRITE_SCALE = 2;        /* 32×32 → 64px */

  var SPRITES = [
    { id: 'nekonin001', file: 'pipo-nekonin001.png', name: '크림 고양이' },
    { id: 'nekonin002', file: 'pipo-nekonin002.png', name: '치즈 고양이' },
    { id: 'nekonin003', file: 'pipo-nekonin003.png', name: '차콜 고양이' },
    { id: 'nekonin004', file: 'pipo-nekonin004.png', name: '스노우 고양이' },
    { id: 'nekonin005', file: 'pipo-nekonin005.png', name: '회색 점박이' },
    { id: 'nekonin006', file: 'pipo-nekonin006.png', name: '삼색 고양이' },
    { id: 'nekonin007', file: 'pipo-nekonin007.png', name: '브라운 고양이' },
    { id: 'nekonin008', file: 'pipo-nekonin008.png', name: '미드나잇 고양이' },
    { id: 'nekonin009', file: 'pipo-nekonin009.png', name: '마법사 고양이' },
    { id: 'nekonin010', file: 'pipo-nekonin010.png', name: '탐정 고양이' },
    { id: 'nekonin011', file: 'pipo-nekonin011.png', name: '베이지 고양이' },
    { id: 'nekonin012', file: 'pipo-nekonin012.png', name: '로봇 고양이' },
    { id: 'nekonin013', file: 'pipo-nekonin013.png', name: '마녀 고양이' },
    { id: 'nekonin014', file: 'pipo-nekonin014.png', name: '기사 고양이' },
    { id: 'nekonin015', file: 'pipo-nekonin015.png', name: '흑염 기사' },
    { id: 'nekonin016', file: 'pipo-nekonin016.png', name: '갈색 곰' },
    { id: 'nekonin017', file: 'pipo-nekonin017.png', name: '검은 곰' },
    { id: 'nekonin018', file: 'pipo-nekonin018.png', name: '판다' },
    { id: 'nekonin019', file: 'pipo-nekonin019.png', name: '천사 고양이' },
    { id: 'nekonin020', file: 'pipo-nekonin020.png', name: '박쥐 곰' },
    { id: 'nekonin021', file: 'pipo-nekonin021.png', name: '호박 고양이' },
    { id: 'nekonin022', file: 'pipo-nekonin022.png', name: '민트 후드 소녀' },
    { id: 'nekonin023', file: 'pipo-nekonin023.png', name: '숲의 소녀' },
    { id: 'nekonin024', file: 'pipo-nekonin024.png', name: '핑크 버니' },
    { id: 'nekonin025', file: 'pipo-nekonin025.png', name: '리본 고양이' },
    { id: 'nekonin026', file: 'pipo-nekonin026.png', name: '세라핌 고양이' },
    { id: 'nekonin027', file: 'pipo-nekonin027.png', name: '악마 고양이' },
    { id: 'nekonin028', file: 'pipo-nekonin028.png', name: '나뭇잎 고양이' },
    { id: 'nekonin029', file: 'pipo-nekonin029.png', name: '안전모 고양이' },
    { id: 'nekonin030', file: 'pipo-nekonin030.png', name: '복숭아 곰' },
    { id: 'nekonin031', file: 'pipo-nekonin031.png', name: '안경 고양이' },
    { id: 'nekonin032', file: 'pipo-nekonin032.png', name: '카우보이 고양이' }
  ];
  var SPRITE_MAP = {};
  SPRITES.forEach(function (s) { s.src = './assets/nekonin/' + s.file; SPRITE_MAP[s.id] = s; });

  var DRINKS = [
    { id: 'sparkling', color: '#bfe9ff', hi: '#eefaff', accent: '#ffe680' },
    { id: 'americano', color: '#6b3d24', hi: '#9a623c', accent: '#f4efe6' },
    { id: 'grapefruit', color: '#ff8b6b', hi: '#ffc4ad', accent: '#ffe066' },
    { id: 'hotchoco', color: '#7a4a2b', hi: '#b98458', accent: '#fff1dc' }
  ];
  var DRINK_MAP = {};
  DRINKS.forEach(function (d) { DRINK_MAP[d.id] = d; });

  /* ── 월드 지오메트리 ── */
  var STAGE_FLOOR = { x: 225, y: 300, w: 510, h: 104 };
  var STAIRS = { x: 420, y: 398, w: 120, h: 84 };
  var MAIN_FLOOR = { x: 20, y: 478, w: 920, h: 770 };
  var WALK_RECTS = [STAGE_FLOOR, STAIRS, MAIN_FLOOR];
  var SCREEN_RECT = { x: 298, y: 86, w: 364, h: 158 };
  var PODIUM = { x: 446, y: 318, w: 68, h: 64 };
  var CARPET = { x: 398, y: 470, w: 164, h: 792 };
  var BAR = { x: 36, y: 990, w: 284, h: 130 };
  var GIFT = { x: 640, y: 990, w: 284, h: 130 };
  var GB_BOARD = { x: 30, y: 250, w: 170, h: 220 };
  var PHOTO_WALL = { x: 760, y: 250, w: 170, h: 220 };
  var SEAT_ROWS = [594, 706, 818, 930];
  var SEAT_COLS_L = [138, 282];
  var SEAT_COLS_R = [678, 822];
  var SEATS = [];
  (function () {
    var i, r, c;
    for (r = 0; r < SEAT_ROWS.length; r++) {
      for (c = 0; c < 2; c++) {
        SEATS.push({ id: 'A' + (r * 2 + c + 1), sx: SEAT_COLS_L[c], sy: SEAT_ROWS[r], side: 'L' });
      }
    }
    for (r = 0; r < SEAT_ROWS.length; r++) {
      for (c = 0; c < 2; c++) {
        SEATS.push({ id: 'B' + (r * 2 + c + 1), sx: SEAT_COLS_R[c], sy: SEAT_ROWS[r], side: 'R' });
      }
    }
  })();
  var SEAT_MAP = {};
  SEATS.forEach(function (s) { SEAT_MAP[s.id] = s; });

  function chairBlockRect(s) { return { x: s.sx - 26, y: s.sy - 58, w: 52, h: 62 }; }
  function chairTapRect(s) { return { x: s.sx - 30, y: s.sy - 56, w: 60, h: 64 }; }
  var SOLIDS = [PODIUM, BAR, GIFT, GB_BOARD, PHOTO_WALL].concat(SEATS.map(chairBlockRect));
  var HOTSPOTS = {
    drink: { id: 'drink', rect: BAR, usePt: { x: 178, y: 1148 }, ctxKey: 'ctx.drink' },
    gift: { id: 'gift', rect: GIFT, usePt: { x: 782, y: 1148 }, ctxKey: 'ctx.gift' },
    guestbook: { id: 'guestbook', rect: GB_BOARD, usePt: { x: 115, y: 514 }, ctxKey: 'ctx.guestbook' },
    photo: { id: 'photo', rect: PHOTO_WALL, usePt: { x: 845, y: 514 }, ctxKey: 'ctx.photo' },
    podium: { id: 'podium', rect: { x: 430, y: 300, w: 100, h: 104 }, usePt: { x: 408, y: 390 }, ctxKey: 'ctx.speech' }
  };
  var HOTSPOT_ORDER = ['podium', 'drink', 'gift', 'guestbook', 'photo'];
  var SPAWN = { x: 480, y: 1176 };
  var CAM_PAD = 90;

  /* ── 팔레트 (3테마) ── */
  var PALETTES = {
    royal: {
      bg: '#0f0b1f', bg2: '#1b1436', sky: '#160f2e', sky2: '#251a4c', wall: '#191233', wall2: '#241a48', glow: '#3a2560',
      floor: '#2c2247', floorAlt: '#33284f', floorLine: '#241b3a',
      carpet: '#a31d32', carpetD: '#7c1326', carpetL: '#c2293f', carpetTrim: '#e8c05c',
      curtain: '#8f1733', curtainD: '#5d0e24', curtainL: '#b32244', curtainTrim: '#f3c95f', valance: '#a81e3e',
      gold: '#f2c95e', goldD: '#b8862c', goldL: '#ffe9a8',
      seat: '#b0243f', seatD: '#76142b', seatL: '#d83b5a',
      wood: '#5a3f66', woodD: '#3b2846', woodL: '#7b5a88',
      screenBg: '#0b0820', screenText: '#ffe9a8', screenSub: '#f5f0ff', beam: '255,232,150',
      star: '#ffe9a8', confetti: ['#f2c95e', '#ffe9a8', '#ff7a93', '#7ce0ff', '#ffffff', '#ffb347'],
      cream: '#f7ecd9', ink: '#3a271c'
    },
    velvet: {
      bg: '#1b0a10', bg2: '#2b1019', sky: '#210a13', sky2: '#3b1422', wall: '#2a0c16', wall2: '#3a1220', glow: '#5a1a2c',
      floor: '#2b141d', floorAlt: '#321923', floorLine: '#21101a',
      carpet: '#9a1628', carpetD: '#6d0d1b', carpetL: '#bf2439', carpetTrim: '#e2b665',
      curtain: '#701024', curtainD: '#440915', curtainL: '#931a33', curtainTrim: '#e6b862', valance: '#7d1329',
      gold: '#e6b862', goldD: '#a9762f', goldL: '#ffe6ad',
      seat: '#931c36', seatD: '#5c0f22', seatL: '#bd3450',
      wood: '#5c2a33', woodD: '#3c1a21', woodL: '#7f3f4a',
      screenBg: '#150712', screenText: '#ffe6ad', screenSub: '#fdeceb', beam: '255,214,150',
      star: '#ffe6ad', confetti: ['#e6b862', '#ffe6ad', '#ff6b7a', '#ffd1dc', '#ffffff', '#c98a4b'],
      cream: '#f8ecd9', ink: '#3d221d'
    },
    midnight: {
      bg: '#06101f', bg2: '#0c1f3a', sky: '#07162b', sky2: '#123159', wall: '#0a1a33', wall2: '#10294d', glow: '#1b4a86',
      floor: '#0f223f', floorAlt: '#14294a', floorLine: '#0a1a30',
      carpet: '#1d4b8f', carpetD: '#143568', carpetL: '#2f69bb', carpetTrim: '#e8c86a',
      curtain: '#164582', curtainD: '#0d2a54', curtainL: '#2260ad', curtainTrim: '#e8c86a', valance: '#1a4f93',
      gold: '#e8c86a', goldD: '#a98a37', goldL: '#ffedb5',
      seat: '#27569a', seatD: '#153563', seatL: '#3f78c4',
      wood: '#1f3a63', woodD: '#132846', woodL: '#2f5286',
      screenBg: '#050d1c', screenText: '#ffedb5', screenSub: '#e9f3ff', beam: '200,228,255',
      star: '#ffedb5', confetti: ['#e8c86a', '#ffedb5', '#6fc3ff', '#9ee7ff', '#ffffff', '#ff8fb1'],
      cream: '#f4f0e4', ink: '#1c2a44'
    }
  };

  /* ────────────────────────────── 상태 ────────────────────────────── */
  var lang = 'ko';
  var themeId = 'royal';
  var pal = PALETTES.royal;
  var currentScreen = 'lobby';
  var modalState = { open: null, adminTab: 'event', editingAwardId: null, deleteConfirmId: null, resetConfirm: false, gbSig: '', avatar: null, photo: { bg: 'gold', frame: 'star' }, adminGiftDraft: null };
  var profile = { avatar: 'nekonin001', nickname: '', ticketSeat: '' };
  var meta = null;
  var guestbook = [];
  var giftClaimed = false;
  var drink = null;          /* { id, pct } */
  var player = { x: SPAWN.x, y: SPAWN.y, dir: 'up', moving: false, walk: 0, sway: 0, seat: null, bubble: '', bubbleAt: 0, speech: '', speechUntil: 0 };
  var walkTarget = null;
  var pendingHotspot = null;
  var keys = {};
  var confetti = [];
  var spotlightBoost = 0;
  var podiumSpeech = null;
  var peers = [];            /* 실시간 접속자(나 제외) — 보간 상태 포함 */
  var lastLocalFxId = '';
  var spriteImgs = {};
  var spritePromises = {};
  var groundCanvas = null;
  var overlayDrawn = 0, overlayCulled = 0;
  var vw = 0, vh = 0, zoom = 1, dpr = 1;
  var cam = { x: W / 2, y: H / 2 };
  var lobbySize = { w: 0, h: 0 };
  var lobbySafe = { top: -1, bottom: -1, ch: -1 };
  var lastFrameT = 0;
  var ctxPillKey = '';
  var toastTimer = null;
  var onlineStatus = { joined: false, connecting: false, error: '', errorQuota: false, isOwner: true, code: '', owner: '', uid: '', peers: [], max: 10 };

  var dom = {};

  /* ────────────────────────────── 유틸 ────────────────────────────── */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function t(key, vars) { return window.AwardsI18N ? window.AwardsI18N.t(lang, key, vars) : key; }
  function uidShort() { return Math.random().toString(36).slice(2, 7); }
  function safeParse(s, fallback) { try { var v = JSON.parse(s); return v == null ? fallback : v; } catch (e) { return fallback; } }
  function lsGet(key, fallback) { try { var raw = window.localStorage.getItem(key); if (raw == null) return fallback; return safeParse(raw, fallback); } catch (e) { return fallback; } }
  function lsSet(key, val) { try { window.localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; } }
  function lsGetRaw(key) { try { return window.localStorage.getItem(key); } catch (e) { return null; } }
  function lsRemove(key) { try { window.localStorage.removeItem(key); } catch (e) {} }

  /* IndexedDB (웰컴 기프트 이미지 백업 저장 — 실패해도 100% 무시하고 계속 동작) */
  var idbPromise = null;
  function idbOpen() {
    if (idbPromise) return idbPromise;
    idbPromise = new Promise(function (resolve) {
      try {
        if (!window.indexedDB) { resolve(null); return; }
        var rq = window.indexedDB.open('awards-v1', 1);
        rq.onupgradeneeded = function () { try { if (!rq.result.objectStoreNames.contains('kv')) rq.result.createObjectStore('kv'); } catch (e) {} };
        rq.onsuccess = function () { try { rq.result.onversionchange = function () { try { rq.result.close(); } catch (e) {} }; } catch (e) {} resolve(rq.result); };
        rq.onerror = function () { resolve(null); };
        rq.onblocked = function () { resolve(null); };
      } catch (e) { resolve(null); }
    });
    return idbPromise;
  }
  function idbSet(key, val) {
    return idbOpen().then(function (db) {
      if (!db) return false;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction('kv', 'readwrite');
          tx.objectStore('kv').put(val, key);
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function () { resolve(false); };
        } catch (e) { resolve(false); }
      });
    }).catch(function () { return false; });
  }
  function idbGet(key) {
    return idbOpen().then(function (db) {
      if (!db) return null;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction('kv', 'readonly');
          var rq = tx.objectStore('kv').get(key);
          rq.onsuccess = function () { resolve(rq.result == null ? null : rq.result); };
          rq.onerror = function () { resolve(null); };
        } catch (e) { resolve(null); }
      });
    }).catch(function () { return null; });
  }

  function defaultMeta() {
    return {
      title: '2026 연말시상식',
      subtitle: '올해도 함께해 줘서 고마워요',
      date: '2026.12.29',
      screenLine: '올해의 주인공 상',
      currentAward: 0,
      awards: [
        { id: 'a1', name: '올해의 주인공 상', winner: '우리 모두', comment: '함께라서 빛났던 한 해였어요!' },
        { id: 'a2', name: '최고의 순간 상', winner: '무대 위의 그 순간', comment: '심장이 두근거렸던 최고의 순간' },
        { id: 'a3', name: '따뜻한 한마디 상', winner: '다정한 관객', comment: '한마디가 오래 남는 따뜻함' },
        { id: 'a4', name: '베스트 드레서 상', winner: '반짝이는 그대', comment: '오늘 밤 가장 눈부신 스타일' }
      ],
      gift: { title: '웰컴 기프트', message: '함께해 주셔서 진심으로 고마워요! 오늘 밤을 즐겨 주세요 ♡', allowGiftDownload: false, image: '' }
    };
  }
  function normalizeMeta(raw) {
    var def = defaultMeta();
    raw = raw && typeof raw === 'object' ? raw : {};
    var awards = [];
    if (Array.isArray(raw.awards)) {
      raw.awards.forEach(function (a, i) {
        if (!a || typeof a !== 'object') return;
        awards.push({
          id: String(a.id || ('a' + (i + 1) + uidShort())).slice(0, 40),
          name: String(a.name || '').slice(0, 60),
          winner: String(a.winner || '').slice(0, 60),
          comment: String(a.comment || '').slice(0, 120)
        });
      });
    } else {
      awards = def.awards;
    }
    var g = (raw.gift && typeof raw.gift === 'object') ? raw.gift : {};
    var out = {
      title: String(raw.title == null ? def.title : raw.title).slice(0, 60) || def.title,
      subtitle: String(raw.subtitle == null ? def.subtitle : raw.subtitle).slice(0, 120),
      date: String(raw.date == null ? def.date : raw.date).slice(0, 40),
      screenLine: String(raw.screenLine == null ? '' : raw.screenLine).slice(0, 80),
      currentAward: typeof raw.currentAward === 'number' ? raw.currentAward : 0,
      awards: awards,
      gift: {
        title: String(g.title == null ? def.gift.title : g.title).slice(0, 60),
        message: String(g.message == null ? def.gift.message : g.message).slice(0, 240),
        allowGiftDownload: !!g.allowGiftDownload,
        image: typeof g.image === 'string' && (g.image.indexOf('data:image/') === 0 || g.image.indexOf('assetref:') === 0) ? g.image : ''
      }
    };
    if (!out.awards.length) out.currentAward = 0;
    else out.currentAward = clamp(Math.round(Number(out.currentAward) || 0), 0, out.awards.length - 1);
    if (!out.screenLine) out.screenLine = currentAwardName();
    return out;
  }
  function currentAward() { return meta && meta.awards && meta.awards.length ? meta.awards[clamp(meta.currentAward || 0, 0, meta.awards.length - 1)] : null; }
  function currentAwardName() {
    var a = currentAward();
    if (a && a.name) return a.name;
    if (meta && meta.screenLine) return meta.screenLine;
    return t('screen.empty');
  }
  function currentScreenLine() {
    if (meta && meta.screenLine) return meta.screenLine;
    return currentAwardName();
  }

  /* ── localStorage 불러오기 / 저장 ── */
  function loadState() {
    var th = lsGet(LS.theme, null);
    themeId = THEME_IDS.indexOf(th) >= 0 ? th : 'royal';
    var lg = lsGet(LS.lang, null);
    lang = LANG_IDS.indexOf(lg) >= 0 ? lg : 'ko';
    var p = lsGet(LS.profile, null);
    if (p && typeof p === 'object') {
      profile = {
        avatar: SPRITE_MAP[p.avatar] ? p.avatar : 'nekonin001',
        nickname: String(p.nickname || '').slice(0, 12),
        ticketSeat: SEAT_MAP[p.ticketSeat] ? p.ticketSeat : ''
      };
    }
    meta = normalizeMeta(lsGet(LS.meta, null) || defaultMeta());
    var gb = lsGet(LS.guestbook, []);
    guestbook = Array.isArray(gb) ? gb.filter(function (g) { return g && g.id && g.text; }).map(function (g) {
      return { id: String(g.id), name: String(g.name || '손님').slice(0, 16), avatar: SPRITE_MAP[g.avatar] ? g.avatar : 'nekonin001', text: String(g.text).slice(0, 120), ts: Number(g.ts) || Date.now() };
    }).slice(-150) : [];
    giftClaimed = lsGet(LS.claimed, false) === true;
    /* 기프트 이미지가 localStorage 용량 때문에 비어 있으면 IndexedDB 백업에서 복원 시도 */
    if (meta.gift.image === '') {
      idbGet('gift_image').then(function (v) {
        if (typeof v === 'string' && v.indexOf('data:image/') === 0 && meta.gift.image === '') {
          meta.gift.image = v;
          updateAllMetaUI();
        }
      }).catch(function () {});
    }
  }
  function persistProfile() { lsSet(LS.profile, profile); }
  function persistGuestbook() { lsSet(LS.guestbook, guestbook.slice(-150)); }
  function persistMeta() {
    var ok = lsSet(LS.meta, meta);
    if (!ok) {
      /* localStorage 용량 초과 등 — 이미지는 IndexedDB 에만 두고 메타는 이미지 없이 저장 */
      var copy;
      try { copy = JSON.parse(JSON.stringify(meta)); } catch (e) { copy = null; }
      if (copy) { copy.gift.image = ''; lsSet(LS.meta, copy); }
    }
    if (meta && meta.gift && typeof meta.gift.image === 'string') {
      idbSet('gift_image', meta.gift.image).catch(function () {});
    }
  }
  /* 사용자 편집 저장 → 로컬 + (방장이면) 온라인 동기화 + UI 갱신 */
  function commitMeta(opts) {
    meta = normalizeMeta(meta);
    persistMeta();
    updateAllMetaUI();
    if (window.AwardsOnline && window.AwardsOnline.pushMeta) window.AwardsOnline.pushMeta(meta);
    if (!opts || !opts.silentAdmin) {
      if (modalState.open === 'admin') renderAdminBody();
    }
  }

  /* ────────────────────────────── 스프라이트 ────────────────────────────── */
  function loadSprites() {
    SPRITES.forEach(function (s) {
      var img = new Image();
      spriteImgs[s.id] = img;
      spritePromises[s.id] = new Promise(function (resolve) {
        img.onload = function () { resolve(img); };
        img.onerror = function () { resolve(null); };
      });
      img.src = s.src;
    });
  }
  function spriteReady(id) {
    var p = spritePromises[id] || spritePromises.nekonin001;
    return p || Promise.resolve(null);
  }
  function drawSpriteFrame(c, img, x, y, dir, col, scale) {
    if (!img || !img.complete || !img.naturalWidth) return false;
    var row = DIR_ROW[dir] || 0;
    c.drawImage(img, col * 32, row * 32, 32, 32, x - 16 * scale, y - 32 * scale, 32 * scale, 32 * scale);
    return true;
  }

  /* ────────────────────────────── Canvas 헬퍼 ────────────────────────────── */
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function fillRR(c, x, y, w, h, r, color) { rr(c, x, y, w, h, r); c.fillStyle = color; c.fill(); }
  function strokeRR(c, x, y, w, h, r, color, lw) { rr(c, x, y, w, h, r); c.strokeStyle = color; c.lineWidth = lw || 1.5; c.stroke(); }
  function ellipse(c, x, y, rx, ry, color) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = color; c.fill(); }
  function fontPx(size, weight) { return (weight || 400) + ' ' + size + 'px Galmuri11, Galmuri9, sans-serif'; }
  function fontSmall(size) { return '400 ' + size + 'px Galmuri9, Galmuri11, sans-serif'; }
  function fontTiny(size) { return '400 ' + size + 'px Galmuri7, Galmuri9, sans-serif'; }
  function fitSize(c, text, maxW, weight, start, min, family) {
    var s = start;
    while (s > min) {
      c.font = (weight || 400) + ' ' + s + 'px ' + (family || 'Galmuri11, sans-serif');
      if (c.measureText(text).width <= maxW) break;
      s -= 1;
    }
    return s;
  }
  function ellipsize(c, text, maxW) {
    text = String(text == null ? '' : text);
    if (c.measureText(text).width <= maxW) return text;
    var cut = text;
    while (cut.length > 1 && c.measureText(cut + '…').width > maxW) cut = cut.slice(0, -1);
    return cut + '…';
  }
  function wrapLines(c, text, maxW, maxLines) {
    text = String(text == null ? '' : text);
    var out = [], line = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (ch === '\n') { out.push(line); line = ''; continue; }
      var test = line + ch;
      if (c.measureText(test).width > maxW && line.length) {
        out.push(line); line = ch;
      } else line = test;
      if (out.length >= maxLines) break;
    }
    if (out.length < maxLines && line) out.push(line);
    else if (out.length >= maxLines && (line || i < text.length)) out[maxLines - 1] = ellipsize(c, out[maxLines - 1] + (i < text.length ? '…' : ''), maxW).replace(/……$/, '…');
    return out;
  }
  function roundRectPath(c, x, y, w, h, r) { rr(c, x, y, w, h, r); }
  function starPath(c, cx, cy, spikes, outerR, innerR) {
    var rot = Math.PI / 2 * 3, step = Math.PI / spikes;
    c.beginPath();
    c.moveTo(cx, cy - outerR);
    for (var i = 0; i < spikes; i++) {
      c.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      c.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    c.closePath();
  }

  /* ────────────────────────────── 충돌 / 이동 ────────────────────────────── */
  function inWalk(x, y) {
    if (x < 0 || y < 0 || x > W || y > H) return false;
    for (var i = 0; i < WALK_RECTS.length; i++) {
      var r = WALK_RECTS[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return true;
    }
    return false;
  }
  function hitsSolid(x, y, rad) {
    for (var i = 0; i < SOLIDS.length; i++) {
      var s = SOLIDS[i];
      var nx = clamp(x, s.x, s.x + s.w), ny = clamp(y, s.y, s.y + s.h);
      var dx = x - nx, dy = y - ny;
      if (dx * dx + dy * dy < rad * rad) return true;
    }
    return false;
  }
  function canStand(x, y, rad) {
    rad = rad == null ? PLAYER_R : rad;
    if (!inWalk(x, y)) return false;
    for (var a = 0; a < 8; a++) {
      var ang = a * Math.PI / 4;
      if (!inWalk(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad)) return false;
    }
    if (hitsSolid(x, y, rad)) return false;
    return true;
  }
  function nearestWalkable(x, y, rad) {
    rad = rad == null ? PLAYER_R : rad;
    if (canStand(x, y, rad)) return { x: x, y: y };
    for (var r = 8; r <= 140; r += 8) {
      for (var a = 0; a < 12; a++) {
        var nx = x + Math.cos(a * Math.PI / 6) * r, ny = y + Math.sin(a * Math.PI / 6) * r;
        if (canStand(nx, ny, rad)) return { x: nx, y: ny };
      }
    }
    return null;
  }

  function seatById(id) { return SEAT_MAP[id] || null; }
  function occupiedSeatIds() {
    var set = {};
    if (player.seat) set[player.seat] = true;
    peers.forEach(function (p) { if (p.seat) set[p.seat] = true; });
    return set;
  }

  /* ────────────────────────────── 좌석 ────────────────────────────── */
  function sitSeat(id) {
    var s = seatById(id);
    if (!s) return false;
    if (player.seat === id) return true;
    if (player.seat) standUp(true);
    walkTarget = null; pendingHotspot = null;
    player.seat = id;
    player.x = s.sx; player.y = s.sy; player.dir = 'up';
    player.moving = false; player.sway = 0; player.walk = 0;
    profile.ticketSeat = id; persistProfile();
    if (window.AwardsOnline && window.AwardsOnline.requestPresence) window.AwardsOnline.requestPresence();
    showToast(t('toast.sat', { seat: id }));
    return true;
  }
  function standUp(silent) {
    if (!player.seat) return;
    var s = seatById(player.seat);
    player.seat = null;
    player.dir = 'up';
    if (s) {
      var pt = nearestWalkable(s.sx, s.sy + 26, PLAYER_R) || { x: s.sx, y: s.sy + 26 };
      player.x = pt.x; player.y = pt.y;
    }
    if (window.AwardsOnline && window.AwardsOnline.requestPresence) window.AwardsOnline.requestPresence();
    if (!silent) showToast(t('toast.stood'));
  }

  /* ────────────────────────────── 컨페티 / 연출 ────────────────────────────── */
  function spawnConfetti(x, y, count) {
    var cols = pal.confetti;
    count = count || 80;
    for (var i = 0; i < count; i++) {
      var ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.5;
      var sp = 140 + Math.random() * 300;
      confetti.push({
        x: x + (Math.random() - 0.5) * 60,
        y: y + (Math.random() - 0.5) * 18,
        vx: Math.cos(ang) * sp * (0.7 + Math.random() * 0.7),
        vy: Math.sin(ang) * sp - 120 - Math.random() * 120,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 10,
        w: 5 + Math.random() * 6,
        h: 3 + Math.random() * 5,
        color: cols[Math.floor(Math.random() * cols.length)],
        life: 2.2 + Math.random() * 1.4,
        max: 3.6,
        shape: Math.random() < 0.25 ? 1 : 0
      });
    }
    if (confetti.length > 420) confetti.splice(0, confetti.length - 420);
  }
  function updateConfetti(dt) {
    for (var i = confetti.length - 1; i >= 0; i--) {
      var p = confetti[i];
      p.vy += 460 * dt;
      p.vx *= (1 - 0.6 * dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      p.life -= dt;
      if (p.life <= 0 || p.y > H + 60) confetti.splice(i, 1);
    }
    if (spotlightBoost > 0) spotlightBoost = Math.max(0, spotlightBoost - dt * 1.15);
    if (podiumSpeech && Date.now() > podiumSpeech.until) podiumSpeech = null;
  }
  function playAwardFx(idx, remote) {
    var a = meta.awards[idx] || null;
    spawnConfetti(480, 250, 120);
    spawnConfetti(340, 320, 40);
    spawnConfetti(620, 320, 40);
    spotlightBoost = 2.9;
    if (a) {
      var text = '🏆 ' + (a.winner || a.name) + (a.comment ? ' — ' + a.comment : '');
      podiumSpeech = { text: text, until: Date.now() + 6000 };
    }
    if (remote && a) showToast(t('toast.awardRemote', { name: a.name || '' }), 3200);
  }
  function acceptanceSpeech() {
    player.speech = t('speech.accept');
    player.speechUntil = Date.now() + 5600;
    spawnConfetti(480, 270, 120);
    spawnConfetti(player.x, player.y - 40, 36);
    spotlightBoost = 2.9;
    showToast(t('toast.speech'));
  }
  function announceAward(idx) {
    if (!meta.awards.length) { showToast(t('toast.noAwards')); return false; }
    idx = ((Math.round(Number(idx) || 0) % meta.awards.length) + meta.awards.length) % meta.awards.length;
    meta.currentAward = idx;
    meta.screenLine = meta.awards[idx].name || '';
    commitMeta();
    playAwardFx(idx, false);
    var a = meta.awards[idx];
    showToast(t('toast.awardNext', { name: a.name, winner: a.winner || '—' }), 3400);
    if (window.AwardsOnline && window.AwardsOnline.isConnected && window.AwardsOnline.isConnected() && window.AwardsOnline.isOwner()) {
      var fx = { id: 'fx-' + Date.now() + '-' + uidShort(), kind: 'award', awardIndex: idx, ts: Date.now() };
      lastLocalFxId = fx.id;
      window.AwardsOnline.triggerFx(fx);
    }
    return true;
  }
  function announceNextAward() {
    if (!meta.awards.length) { showToast(t('toast.noAwards')); return false; }
    return announceAward(((meta.currentAward || 0) + 1) % meta.awards.length);
  }

  /* ────────────────────────────── 드링크 ────────────────────────────── */
  function orderDrink(id) {
    if (!DRINK_MAP[id]) return false;
    drink = { id: id, pct: 100 };
    updateDrinkDock();
    if (window.AwardsOnline && window.AwardsOnline.requestPresence) window.AwardsOnline.requestPresence();
    showToast(t('drink.ordered', { name: t('drink.' + id) }));
    return true;
  }
  function sipDrink() {
    if (!drink) return;
    if (drink.pct <= 0) { showToast(t('drink.finished')); return; }
    drink.pct = Math.max(0, drink.pct - 25);
    updateDrinkDock();
    if (window.AwardsOnline && window.AwardsOnline.requestPresence) window.AwardsOnline.requestPresence();
    if (drink.pct === 0) showToast(t('drink.finished'));
  }
  function updateDrinkDock() {
    if (!dom.drinkDock) return;
    var has = !!drink;
    dom.drinkDock.classList.toggle('hidden', !has);
    document.body.classList.toggle('has-drink', has);
    if (!has) return;
    dom.drinkDockName.textContent = t('drink.' + drink.id);
    dom.drinkDockPct.textContent = drink.pct + '%';
    dom.drinkDockFill.style.width = drink.pct + '%';
    dom.sipBtn.disabled = drink.pct <= 0;
    drawDrinkCup(dom.drinkDockIcon.getContext('2d', { willReadFrequently: true }), drink.id, 18, 42, 20, 36, drink.pct);
  }
  /* 드링크 컵 벡터 픽셀 드로잉 (모든 크기 공용) */
  function drawDrinkCup(c, id, cx, baseY, w, h, pct, noClear) {
    var d = DRINK_MAP[id] || DRINKS[0];
    if (!c) return;
    if (!noClear) c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    c.save();
    c.imageSmoothingEnabled = false;
    var glassH = h * 0.84, topY = baseY - glassH;
    var topW = w, botW = w * 0.76;
    var isMug = (id === 'americano' || id === 'hotchoco');
    var hasStraw = (id === 'sparkling' || id === 'grapefruit');
    /* 빨대 */
    if (hasStraw) {
      c.strokeStyle = d.accent; c.lineWidth = Math.max(1.5, w * 0.09); c.lineCap = 'round';
      c.beginPath(); c.moveTo(cx + w * 0.14, topY - h * 0.1); c.lineTo(cx + w * 0.34, topY + glassH * 0.28); c.stroke();
    }
    /* 머그 손잡이 */
    if (isMug) {
      c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = Math.max(1.5, w * 0.1);
      c.beginPath(); c.arc(cx + topW * 0.5, topY + glassH * 0.42, w * 0.24, -Math.PI * 0.45, Math.PI * 0.45); c.stroke();
    }
    function glassPath() {
      c.beginPath();
      c.moveTo(cx - topW / 2, topY);
      c.lineTo(cx + topW / 2, topY);
      c.lineTo(cx + botW / 2, baseY);
      c.lineTo(cx - botW / 2, baseY);
      c.closePath();
    }
    /* 유리 몸통 */
    glassPath();
    c.fillStyle = isMug ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.16)';
    c.fill();
    /* 액체 */
    var frac = clamp((pct == null ? 100 : pct) / 100, 0, 1);
    if (frac > 0) {
      var liqH = glassH * 0.9 * frac;
      var liqTopY = baseY - liqH;
      var wAtLiq = topW + (botW - topW) * ((liqTopY - topY) / glassH);
      c.save();
      glassPath(); c.clip();
      c.fillStyle = d.color;
      c.fillRect(cx - topW / 2 - 1, liqTopY, topW + 2, baseY - liqTopY + 1);
      /* 하이라이트 */
      c.fillStyle = 'rgba(255,255,255,0.32)';
      c.fillRect(cx - topW * 0.34, liqTopY + glassH * 0.06, Math.max(1.5, w * 0.1), Math.max(0, liqH - glassH * 0.12));
      /* 액체 표면 */
      c.fillStyle = d.hi;
      c.fillRect(cx - wAtLiq / 2, liqTopY, wAtLiq, Math.max(1.5, h * 0.055));
      /* 버블 (스파클링) */
      if (id === 'sparkling') {
        c.fillStyle = 'rgba(255,255,255,0.85)';
        var bub = [[-0.18, 0.78], [0.12, 0.6], [-0.05, 0.42], [0.2, 0.88], [0.02, 0.7]];
        for (var i = 0; i < bub.length; i++) {
          var bx = cx + bub[i][0] * w, by = baseY - glassH * bub[i][1] * frac;
          if (by > liqTopY) c.fillRect(bx, by, Math.max(1.5, w * 0.07), Math.max(1.5, w * 0.07));
        }
      }
      /* 자몽 조각 */
      if (id === 'grapefruit') {
        c.fillStyle = '#ffd7c7';
        c.beginPath(); c.arc(cx + topW * 0.22, liqTopY + 1, w * 0.2, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#ff6a52';
        c.beginPath(); c.arc(cx + topW * 0.22, liqTopY + 1, w * 0.13, 0, Math.PI * 2); c.fill();
      }
      /* 핫초코 크림 & 김 */
      if (id === 'hotchoco') {
        c.fillStyle = '#fff4e4';
        c.fillRect(cx - wAtLiq / 2 + 1, liqTopY - h * 0.03, wAtLiq - 2, Math.max(2, h * 0.07));
      }
      c.restore();
    }
    /* 테두리 */
    glassPath();
    c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = Math.max(1, w * 0.055); c.stroke();
    /* 윗면 입구 */
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.fillRect(cx - topW / 2, topY - 1, topW, Math.max(1, h * 0.035));
    /* 김 (핫초코) */
    if (id === 'hotchoco' && frac > 0) {
      c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = Math.max(1, w * 0.045); c.lineCap = 'round';
      for (var k = -1; k <= 1; k++) {
        c.beginPath();
        c.moveTo(cx + k * w * 0.22, topY - h * 0.08);
        c.quadraticCurveTo(cx + k * w * 0.22 - w * 0.08, topY - h * 0.16, cx + k * w * 0.22, topY - h * 0.24);
        c.stroke();
      }
    }
    c.restore();
  }

  /* ────────────────────────────── 접지(ground) 캐시 ────────────────────────────── */
  function buildGround() {
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var g = c.getContext('2d', { willReadFrequently: true });
    var p = pal;
    /* 바닥 전체 */
    g.fillStyle = p.floor; g.fillRect(0, 0, W, H);
    /* 마루 판자 (3/4 탑다운 극장 바닥) */
    var row = 0;
    for (var y = 300; y < H; y += 32, row++) {
      g.fillStyle = (row % 2 === 0) ? p.floor : p.floorAlt;
      g.fillRect(0, y, W, 32);
      g.fillStyle = p.floorLine; g.fillRect(0, y + 31, W, 1);
      for (var x = (row % 2 ? 0 : 44); x < W; x += 92) {
        g.fillStyle = p.floorLine; g.fillRect(x, y, 1, 31);
      }
    }
    /* 위쪽 벽면 기본 */
    g.fillStyle = p.wall; g.fillRect(0, 0, W, 300);
    /* 좌우 벽 골드 패널 장식 */
    [0, 810].forEach(function (px) {
      g.fillStyle = p.wall2; g.fillRect(px + 6, 24, 144, 270);
      g.strokeStyle = p.goldD; g.lineWidth = 2; g.strokeRect(px + 14, 34, 128, 250);
      for (var yy = 70; yy < 270; yy += 52) {
        g.fillStyle = p.gold; g.globalAlpha = 0.35;
        starPath(g, px + 78, yy, 5, 10, 4.5); g.fill();
        g.globalAlpha = 1;
      }
    });
    /* 레드카펫 통로 */
    g.fillStyle = p.carpetTrim; g.fillRect(CARPET.x - 6, CARPET.y, CARPET.w + 12, CARPET.h);
    g.fillStyle = p.carpet; g.fillRect(CARPET.x, CARPET.y, CARPET.w, CARPET.h);
    g.fillStyle = p.carpetD; g.fillRect(CARPET.x + 8, CARPET.y, 4, CARPET.h); g.fillRect(CARPET.x + CARPET.w - 12, CARPET.y, 4, CARPET.h);
    /* 카펫 다이아 패턴 */
    for (var cy = CARPET.y + 54; cy < CARPET.y + CARPET.h - 20; cy += 104) {
      g.fillStyle = p.carpetL;
      g.beginPath(); g.moveTo(480, cy - 26); g.lineTo(508, cy); g.lineTo(480, cy + 26); g.lineTo(452, cy); g.closePath(); g.fill();
      g.strokeStyle = p.carpetTrim; g.lineWidth = 2.5; g.stroke();
      g.fillStyle = p.goldL;
      starPath(g, 480, cy, 4, 9, 4); g.fill();
    }
    /* 카펫 골드 스터드 */
    for (var sy = CARPET.y + 30; sy < CARPET.y + CARPET.h; sy += 52) {
      g.fillStyle = p.gold; g.globalAlpha = 0.7;
      g.fillRect(CARPET.x + 18, sy, 4, 4); g.fillRect(CARPET.x + CARPET.w - 22, sy, 4, 4);
      g.globalAlpha = 1;
    }
    /* 무대 바닥 (우드 플랭크) x225..735 y300..404 */
    g.fillStyle = p.woodD; g.fillRect(225, 300, 510, 104);
    for (var sy2 = 300; sy2 < 404; sy2 += 13) {
      g.fillStyle = ((sy2 - 300) / 13) % 2 === 0 ? p.wood : p.woodL;
      g.globalAlpha = 0.85;
      g.fillRect(227, sy2, 506, 11);
      g.globalAlpha = 1;
      g.fillStyle = p.woodD; g.fillRect(227, sy2 + 11, 506, 2);
    }
    g.strokeStyle = p.gold; g.lineWidth = 3; g.strokeRect(226.5, 301.5, 507, 101);
    /* 무대 앞 파시야 (계단 제외) */
    g.fillStyle = p.woodD; g.fillRect(213, 404, 207, 20); g.fillRect(540, 404, 207, 20);
    g.fillStyle = p.gold; g.fillRect(213, 404, 207, 3); g.fillRect(540, 404, 207, 3);
    g.fillStyle = p.wood; g.fillRect(213, 417, 207, 7); g.fillRect(540, 417, 207, 7);
    /* 파시야 풋라이트 */
    for (var fx = 234; fx < 414; fx += 34) { g.fillStyle = p.goldL; g.beginPath(); g.arc(fx, 412, 3.2, 0, Math.PI * 2); g.fill(); }
    for (var fx2 = 558; fx2 < 738; fx2 += 34) { g.fillStyle = p.goldL; g.beginPath(); g.arc(fx2, 412, 3.2, 0, Math.PI * 2); g.fill(); }
    /* 무대 계단 x420..540 y404..482 (4단) */
    var stepH = 19.5;
    for (var s = 0; s < 4; s++) {
      var stY = 404 + s * stepH;
      g.fillStyle = p.woodL; g.fillRect(420, stY, 120, 6);
      g.fillStyle = p.wood; g.fillRect(420, stY + 6, 120, stepH - 8);
      g.fillStyle = p.woodD; g.fillRect(420, stY + stepH - 2, 120, 2);
    }
    g.strokeStyle = p.gold; g.lineWidth = 3; g.strokeRect(421.5, 404, 117, 78);
    /* 계단 위 레드 러너 */
    g.fillStyle = p.carpetTrim; g.fillRect(438, 404, 84, 78);
    g.fillStyle = p.carpet; g.fillRect(442, 404, 76, 78);
    for (var sr = 0; sr < 4; sr++) {
      g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(442, 404 + (sr + 1) * stepH - 2, 76, 2);
      g.fillStyle = p.carpetL; g.fillRect(442, 404 + sr * stepH + 2, 76, 2);
    }
    /* 입구 매트 & 골드 라인 */
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(380, 1258, 200, 14);
    g.fillStyle = p.goldD; g.fillRect(376, 1254, 208, 4);
    /* 좌석 구역 안내 러그 테두리 (은은하게) */
    g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 3;
    g.strokeRect(84, 512, 236, 476); g.strokeRect(640, 512, 236, 476);
    /* 모서리 별 장식 */
    [[60, 1232], [900, 1232], [60, 504], [900, 504]].forEach(function (pt) {
      g.fillStyle = p.gold; g.globalAlpha = 0.35; starPath(g, pt[0], pt[1], 4, 10, 4); g.fill(); g.globalAlpha = 1;
    });
    groundCanvas = c;
  }

  /* ────────────────────────────── 무대·오브젝트 드로잉 ────────────────────────────── */
  function drawCurtain(c, x, y, w, h, side, tSec) {
    var p = pal;
    c.save();
    c.beginPath(); c.rect(x, y, w, h); c.clip();
    c.fillStyle = p.curtainD; c.fillRect(x, y, w, h);
    /* 세로 주름 */
    var folds = 5;
    var fw = w / folds;
    for (var i = 0; i < folds; i++) {
      var sway = Math.sin(tSec * 1.1 + i * 0.8) * 2.2;
      var fx = x + i * fw;
      c.fillStyle = i % 2 === 0 ? p.curtain : p.curtainL;
      c.globalAlpha = i % 2 === 0 ? 0.95 : 0.65;
      c.beginPath();
      c.moveTo(fx, y);
      c.lineTo(fx + fw, y);
      c.lineTo(fx + fw + sway * 0.5, y + h);
      c.lineTo(fx + sway * 0.5, y + h);
      c.closePath(); c.fill();
      c.globalAlpha = 1;
    }
    /* 골드 커튼 띠(타이백) */
    var tieY = y + h * 0.66;
    c.fillStyle = p.curtainTrim;
    c.fillRect(x, tieY, w, 8);
    c.fillStyle = p.goldL; c.fillRect(x, tieY + 2, w, 2);
    c.fillStyle = p.curtainTrim;
    c.beginPath(); c.arc(side === 'L' ? x + w : x, tieY + 4, 11, 0, Math.PI * 2); c.fill();
    c.fillStyle = p.goldD; c.beginPath(); c.arc(side === 'L' ? x + w : x, tieY + 4, 5, 0, Math.PI * 2); c.fill();
    /* 아래로 살짝 접힌 부분 */
    c.globalAlpha = 0.35; c.fillStyle = 'rgba(0,0,0,0.6)';
    c.fillRect(x, tieY + 10, w, 4);
    c.globalAlpha = 1;
    c.restore();
  }

  function drawStageDynamic(c, tNow) {
    var p = pal;
    var tSec = tNow / 1000;
    /* 프로시니엄 (무대 입구 프레임) */
    fillRR(c, 140, 4, 680, 298, 22, p.wall2);
    strokeRR(c, 140, 4, 680, 298, 22, p.gold, 4);
    c.fillStyle = p.goldD; c.fillRect(148, 290, 664, 6);
    /* 커튼 */
    drawCurtain(c, 150, 18, 150, 276, 'L', tSec);
    drawCurtain(c, 660, 18, 150, 276, 'R', tSec);
    /* 상단 발랑스 (물결 커튼 + 전구) */
    c.fillStyle = p.valance; c.fillRect(150, 10, 660, 56);
    c.fillStyle = p.curtainD;
    for (var sx = 150; sx < 810; sx += 44) {
      c.beginPath(); c.arc(sx + 22, 66, 22, 0, Math.PI); c.fill();
    }
    c.fillStyle = p.curtainTrim; c.fillRect(150, 74, 660, 4);
    c.fillStyle = p.curtainL; c.globalAlpha = 0.5; c.fillRect(150, 26, 660, 3); c.globalAlpha = 1;
    /* 발랑스 전구 (반짝임) */
    for (var bi = 0; bi < 20; bi++) {
      var bx = 162 + bi * 33;
      var tw = 0.55 + 0.45 * Math.sin(tSec * 2.4 + bi * 0.9);
      var rr2 = 4.2 + tw * 1.2;
      c.fillStyle = 'rgba(' + p.beam + ',' + (0.16 * tw) + ')';
      c.beginPath(); c.arc(bx, 80, rr2 + 6, 0, Math.PI * 2); c.fill();
      c.fillStyle = tw > 0.72 ? '#fffdf0' : p.goldL;
      c.beginPath(); c.arc(bx, 80, rr2, 0, Math.PI * 2); c.fill();
    }
    /* 대형 스크린 */
    var s = SCREEN_RECT;
    fillRR(c, s.x - 7, s.y - 7, s.w + 14, s.h + 14, 12, '#070512');
    strokeRR(c, s.x - 7, s.y - 7, s.w + 14, s.h + 14, 12, p.gold, 3.5);
    strokeRR(c, s.x - 2, s.y - 2, s.w + 4, s.h + 4, 8, p.goldD, 1.5);
    var grd = c.createLinearGradient(0, s.y, 0, s.y + s.h);
    grd.addColorStop(0, p.screenBg);
    grd.addColorStop(1, '#141030');
    c.fillStyle = grd; c.fillRect(s.x, s.y, s.w, s.h);
    /* 스캔라인 */
    c.fillStyle = 'rgba(255,255,255,0.03)';
    for (var ly = s.y; ly < s.y + s.h; ly += 4) c.fillRect(s.x, ly, s.w, 1);
    /* 스크린 내용 */
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillStyle = p.gold;
    c.font = fontSmall(11);
    c.fillText('★  AWARDS NIGHT  ★', 480, s.y + 20);
    /* 제목 */
    var title = meta.title || '';
    var fs = fitSize(c, title, s.w - 28, 700, 24, 13);
    c.font = fontPx(fs, 700);
    c.fillStyle = '#fff7e6';
    c.fillText(ellipsize(c, title, s.w - 28), 480, s.y + 46);
    /* 구분선 */
    c.fillStyle = p.gold; c.globalAlpha = 0.7; c.fillRect(330, s.y + 55, 300, 1.5); c.globalAlpha = 1;
    /* 현재 부문 (screenLine) */
    var line = currentScreenLine() || t('screen.empty');
    var fs2 = fitSize(c, line, s.w - 28, 700, 18, 11);
    c.font = fontPx(fs2, 700);
    c.fillStyle = p.screenText;
    c.fillText(ellipsize(c, line, s.w - 28), 480, s.y + 78);
    /* 수상자 */
    var aw = currentAward();
    if (aw && aw.winner) {
      var wtxt = '★ ' + aw.winner + ' ★';
      var fs3 = fitSize(c, wtxt, s.w - 36, 700, 15, 10);
      c.font = fontPx(fs3, 700);
      c.fillStyle = p.screenSub;
      c.fillText(ellipsize(c, wtxt, s.w - 36), 480, s.y + 101);
      if (aw.comment) {
        c.font = fontSmall(11);
        c.fillStyle = 'rgba(245,240,255,0.82)';
        c.fillText(ellipsize(c, aw.comment, s.w - 30), 480, s.y + 123);
      }
    } else {
      c.font = fontSmall(11);
      c.fillStyle = 'rgba(245,240,255,0.7)';
      c.fillText(t('screen.empty'), 480, s.y + 104);
    }
    /* 스크린 하단 장식 */
    c.fillStyle = p.gold; c.globalAlpha = 0.6;
    c.fillRect(464, s.y + 136, 32, 2); c.globalAlpha = 1;
    if (spotlightBoost > 0) {
      c.fillStyle = 'rgba(' + p.beam + ',' + Math.min(0.18, spotlightBoost * 0.06) + ')';
      c.fillRect(s.x, s.y, s.w, s.h);
    }
    /* 스크린 양옆 별 장식등 */
    [[268, 120], [692, 120], [268, 205], [692, 205]].forEach(function (pt, i) {
      var tw = 0.5 + 0.5 * Math.sin(tSec * 1.8 + i);
      c.fillStyle = 'rgba(' + p.beam + ',' + (0.2 + 0.2 * tw) + ')';
      c.beginPath(); c.arc(pt[0], pt[1], 13, 0, Math.PI * 2); c.fill();
      c.fillStyle = p.goldL; starPath(c, pt[0], pt[1], 5, 7, 3); c.fill();
    });
  }

  function drawSpotlights(c, tNow) {
    var tSec = tNow / 1000;
    var boost = spotlightBoost > 0 ? Math.min(1, spotlightBoost / 1.8) : 0;
    var p = pal;
    c.save();
    c.globalCompositeOperation = 'lighter';
    var beams = [
      { sx: 236, sy: 26, ang: Math.PI / 2 - 0.42 + Math.sin(tSec * 0.55) * 0.30, len: 390, spread: 0.16 },
      { sx: 724, sy: 26, ang: Math.PI / 2 + 0.42 + Math.sin(tSec * 0.47 + 1.3) * 0.30, len: 390, spread: 0.16 },
      { sx: 480, sy: 20, ang: Math.PI / 2 + Math.sin(tSec * 0.38) * 0.20, len: 360, spread: 0.13 }
    ];
    beams.forEach(function (b, i) {
      var ex = b.sx + Math.cos(b.ang) * b.len;
      var ey = b.sy + Math.sin(b.ang) * b.len;
      var px = -Math.sin(b.ang), py = Math.cos(b.ang);
      var halfStart = 6, halfEnd = Math.tan(b.spread) * b.len;
      var g = c.createLinearGradient(b.sx, b.sy, ex, ey);
      var a0 = (0.20 + boost * 0.32) * (i === 2 ? 0.7 : 1);
      g.addColorStop(0, 'rgba(' + p.beam + ',' + a0 + ')');
      g.addColorStop(0.55, 'rgba(' + p.beam + ',' + (a0 * 0.45) + ')');
      g.addColorStop(1, 'rgba(' + p.beam + ',0)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(b.sx + px * halfStart, b.sy + py * halfStart);
      c.lineTo(b.sx - px * halfStart, b.sy - py * halfStart);
      c.lineTo(ex - px * halfEnd, ey - py * halfEnd);
      c.lineTo(ex + px * halfEnd, ey + py * halfEnd);
      c.closePath(); c.fill();
    });
    /* 무대 바닥 스포트라이트 풀 */
    var rg = c.createRadialGradient(480, 352, 10, 480, 352, 170);
    rg.addColorStop(0, 'rgba(' + p.beam + ',' + (0.16 + boost * 0.34) + ')');
    rg.addColorStop(1, 'rgba(' + p.beam + ',0)');
    c.fillStyle = rg;
    c.beginPath(); c.ellipse(480, 352, 190, 62, 0, 0, Math.PI * 2); c.fill();
    if (boost > 0) {
      var rg2 = c.createRadialGradient(480, 322, 4, 480, 322, 130);
      rg2.addColorStop(0, 'rgba(' + p.beam + ',' + (0.30 * boost) + ')');
      rg2.addColorStop(1, 'rgba(' + p.beam + ',0)');
      c.fillStyle = rg2;
      c.beginPath(); c.arc(480, 322, 130, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }

  /* ── 의자 ── */
  function drawChairCushion(c, s) {
    var p = pal;
    ellipse(c, s.sx, s.sy + 4, 30, 7, 'rgba(0,0,0,0.35)');
    fillRR(c, s.sx - 22, s.sy + 1, 6, 9, 2, p.goldD);
    fillRR(c, s.sx + 16, s.sy + 1, 6, 9, 2, p.goldD);
    /* 좌판 */
    fillRR(c, s.sx - 26, s.sy - 46, 52, 30, 8, p.seatD);
    c.fillStyle = p.seatL; c.globalAlpha = 0.5;
    fillRR(c, s.sx - 22, s.sy - 43, 44, 6, 3, p.seatL);
    c.globalAlpha = 1;
    /* 팔걸이 */
    fillRR(c, s.sx - 33, s.sy - 44, 9, 36, 4, p.woodL);
    strokeRR(c, s.sx - 33, s.sy - 44, 9, 36, 4, p.goldD, 1.2);
    fillRR(c, s.sx + 24, s.sy - 44, 9, 36, 4, p.woodL);
    strokeRR(c, s.sx + 24, s.sy - 44, 9, 36, 4, p.goldD, 1.2);
  }
  function drawChairBack(c, s) {
    var p = pal;
    fillRR(c, s.sx - 28, s.sy - 24, 56, 28, 8, p.seat);
    strokeRR(c, s.sx - 28, s.sy - 24, 56, 28, 8, p.gold, 1.6);
    c.fillStyle = p.goldL; c.fillRect(s.sx - 24, s.sy - 22, 48, 2.5);
    /* 버튼 장식 */
    for (var i = -1; i <= 1; i++) {
      c.fillStyle = p.goldD; c.beginPath(); c.arc(s.sx + i * 15, s.sy - 9, 2.4, 0, Math.PI * 2); c.fill();
    }
    /* 좌석 번호 */
    c.font = fontSmall(10); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillStyle = 'rgba(255,240,200,0.9)';
    c.fillText(s.id, s.sx, s.sy + 1);
  }
  function drawChair(c, s) {
    drawChairCushion(c, s);
    drawChairBack(c, s);
  }

  /* ── 웰컴 드링크 바 ── */
  function drawBar(c) {
    var b = BAR, p = pal;
    ellipse(c, b.x + b.w / 2, b.y + b.h + 2, b.w / 2 + 6, 10, 'rgba(0,0,0,0.38)');
    /* 본체 */
    fillRR(c, b.x, b.y + 18, b.w, b.h - 18, 12, p.woodD);
    /* 상단 카운터 */
    fillRR(c, b.x - 4, b.y, b.w + 8, 30, 10, p.woodL);
    strokeRR(c, b.x - 4, b.y, b.w + 8, 30, 10, p.gold, 2.5);
    /* 앞판 세로 슬랫 */
    c.fillStyle = p.wood;
    for (var x = b.x + 14; x < b.x + b.w - 8; x += 26) c.fillRect(x, b.y + 38, 14, 76);
    c.strokeStyle = p.goldD; c.lineWidth = 1; c.strokeRect(b.x + 8, b.y + 34, b.w - 16, 84);
    /* 간판 */
    fillRR(c, b.x + 44, b.y + 56, b.w - 88, 30, 8, 'rgba(10,7,22,0.82)');
    strokeRR(c, b.x + 44, b.y + 56, b.w - 88, 30, 8, p.gold, 1.8);
    c.font = fontSmall(13); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = p.goldL;
    c.fillText(ellipsize(c, t('map.sign.bar'), b.w - 100), b.x + b.w / 2, b.y + 72);
    /* 카운터 위 드링크 4종 미니컵 */
    var xs = [b.x + 50, b.x + 112, b.x + 174, b.x + 236];
    for (var i = 0; i < DRINKS.length; i++) {
      drawDrinkCup(c, DRINKS[i].id, xs[i], b.y + 18, 20, 32, 100, true);
      /* 반짝이 */
      c.fillStyle = p.goldL; c.globalAlpha = 0.6;
      c.fillRect(xs[i] + 12, b.y + 2, 2, 2); c.fillRect(xs[i] - 14, b.y + 6, 2, 2);
      c.globalAlpha = 1;
    }
    /* 하단 골드 트림 */
    c.fillStyle = p.gold; c.fillRect(b.x + 6, b.y + b.h - 8, b.w - 12, 3);
    /* 오른쪽 위 미니 네온별 */
    c.fillStyle = p.goldL; starPath(c, b.x + b.w - 16, b.y + 34, 5, 7, 3); c.fill();
  }

  /* ── 웰컴 기프트 데스크 ── */
  function drawGiftDesk(c, tNow) {
    var g = GIFT, p = pal;
    var tSec = tNow / 1000;
    ellipse(c, g.x + g.w / 2, g.y + g.h + 2, g.w / 2 + 6, 10, 'rgba(0,0,0,0.38)');
    fillRR(c, g.x, g.y + 18, g.w, g.h - 18, 12, p.woodD);
    fillRR(c, g.x - 4, g.y, g.w + 8, 30, 10, p.woodL);
    strokeRR(c, g.x - 4, g.y, g.w + 8, 30, 10, p.gold, 2.5);
    c.fillStyle = p.wood;
    for (var x = g.x + 14; x < g.x + g.w - 8; x += 26) c.fillRect(x, g.y + 38, 14, 76);
    c.strokeStyle = p.goldD; c.lineWidth = 1; c.strokeRect(g.x + 8, g.y + 34, g.w - 16, 84);
    fillRR(c, g.x + 44, g.y + 56, g.w - 88, 30, 8, 'rgba(10,7,22,0.82)');
    strokeRR(c, g.x + 44, g.y + 56, g.w - 88, 30, 8, p.gold, 1.8);
    c.font = fontSmall(13); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = p.goldL;
    c.fillText(ellipsize(c, t('map.sign.gift'), g.w - 100), g.x + g.w / 2, g.y + 72);
    /* 카운터 위 기프트 백 3개 */
    drawGiftBagSmall(c, g.x + 62, g.y + 14, 1.0 + Math.sin(tSec * 1.6) * 0.02);
    drawGiftBagSmall(c, g.x + 130, g.y + 14, 1.16 + Math.sin(tSec * 1.6 + 1) * 0.025);
    drawGiftBagSmall(c, g.x + 198, g.y + 14, 0.94 + Math.sin(tSec * 1.6 + 2) * 0.02);
    /* 카드 스택 */
    fillRR(c, g.x + 226, g.y - 2, 30, 18, 3, '#fff3da');
    strokeRR(c, g.x + 226, g.y - 2, 30, 18, 3, p.goldD, 1.2);
    c.fillStyle = p.carpet; c.fillRect(g.x + 231, g.y + 4, 20, 2); c.fillRect(g.x + 231, g.y + 8, 14, 2);
    c.fillStyle = p.gold; c.fillRect(g.x + 6, g.y + g.h - 8, g.w - 12, 3);
  }
  function drawGiftBagSmall(c, cx, baseY, sc) {
    var p = pal;
    var w = 40 * sc, h = 44 * sc;
    fillRR(c, cx - w / 2, baseY - h, w, h, 6 * sc, p.gold);
    strokeRR(c, cx - w / 2, baseY - h, w, h, 6 * sc, p.goldL, 1.5);
    c.fillStyle = p.carpet; c.fillRect(cx - 4 * sc, baseY - h, 8 * sc, h);
    c.fillRect(cx - w / 2, baseY - h * 0.62, w, 6 * sc);
    /* 리본 */
    c.fillStyle = p.goldL;
    c.beginPath(); c.arc(cx - 8 * sc, baseY - h - 2 * sc, 6 * sc, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(cx + 8 * sc, baseY - h - 2 * sc, 6 * sc, 0, Math.PI * 2); c.fill();
    c.fillStyle = p.gold; c.beginPath(); c.arc(cx, baseY - h, 4 * sc, 0, Math.PI * 2); c.fill();
  }

  /* ── 축하 방명록 보드 ── */
  function drawGuestbookBoard(c) {
    var b = GB_BOARD, p = pal;
    ellipse(c, b.x + b.w / 2, b.y + b.h + 4, b.w / 2 + 4, 8, 'rgba(0,0,0,0.35)');
    /* 받침 다리 */
    c.fillStyle = p.woodD;
    c.beginPath(); c.moveTo(b.x + 18, b.y + b.h - 6); c.lineTo(b.x + 4, b.y + b.h + 8); c.lineTo(b.x + 16, b.y + b.h + 8); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(b.x + b.w - 18, b.y + b.h - 6); c.lineTo(b.x + b.w - 4, b.y + b.h + 8); c.lineTo(b.x + b.w - 16, b.y + b.h + 8); c.closePath(); c.fill();
    /* 프레임 */
    fillRR(c, b.x, b.y, b.w, b.h - 12, 10, p.woodL);
    strokeRR(c, b.x, b.y, b.w, b.h - 12, 10, p.gold, 3);
    /* 종이 */
    fillRR(c, b.x + 10, b.y + 34, b.w - 20, b.h - 58, 6, p.cream);
    strokeRR(c, b.x + 10, b.y + 34, b.w - 20, b.h - 58, 6, p.goldD, 1.5);
    /* 헤더 */
    fillRR(c, b.x + 16, b.y + 8, b.w - 32, 24, 8, p.carpet);
    strokeRR(c, b.x + 16, b.y + 8, b.w - 32, 24, 8, p.gold, 1.5);
    c.font = fontSmall(11.5); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = p.goldL;
    c.fillText(ellipsize(c, t('map.sign.board'), b.w - 44), b.x + b.w / 2, b.y + 21);
    /* 최근 메시지 미리보기 (최신 3개) */
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    var latest = guestbook.slice(-3);
    if (!latest.length) {
      c.font = fontSmall(10); c.fillStyle = 'rgba(90,60,40,0.7)'; c.textAlign = 'center';
      var lines = wrapLines(c, t('gb.empty'), b.w - 44, 3);
      for (var li = 0; li < lines.length; li++) c.fillText(lines[li], b.x + b.w / 2, b.y + 68 + li * 16);
    } else {
      var yy = b.y + 58;
      for (var i = 0; i < latest.length; i++) {
        var m = latest[i];
        c.font = fontSmall(9.5); c.fillStyle = p.carpet; c.fillText(ellipsize(c, m.name, b.w - 44), b.x + 20, yy);
        c.font = fontSmall(9); c.fillStyle = p.ink; c.fillText(ellipsize(c, m.text, b.w - 44), b.x + 20, yy + 13);
        yy += 36;
        if (yy > b.y + b.h - 44) break;
      }
    }
    /* 압정 & 별 장식 */
    c.fillStyle = p.gold; c.beginPath(); c.arc(b.x + 16, b.y + 42, 3, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(b.x + b.w - 16, b.y + 42, 3, 0, Math.PI * 2); c.fill();
    starPath(c, b.x + b.w - 14, b.y + 18, 5, 6, 2.6); c.fill();
  }

  /* ── 포토월 (Step & Repeat) ── */
  function drawPhotoWall(c, tNow) {
    var b = PHOTO_WALL, p = pal;
    var tSec = tNow / 1000;
    ellipse(c, b.x + b.w / 2, b.y + b.h + 4, b.w / 2 + 4, 8, 'rgba(0,0,0,0.35)');
    c.fillStyle = p.woodD;
    c.beginPath(); c.moveTo(b.x + 18, b.y + b.h - 6); c.lineTo(b.x + 4, b.y + b.h + 8); c.lineTo(b.x + 16, b.y + b.h + 8); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(b.x + b.w - 18, b.y + b.h - 6); c.lineTo(b.x + b.w - 4, b.y + b.h + 8); c.lineTo(b.x + b.w - 16, b.y + b.h + 8); c.closePath(); c.fill();
    /* 백드롭 */
    var gx = b.x, gy = b.y + 4, gw = b.w, gh = b.h - 22;
    var grd = c.createLinearGradient(gx, gy, gx + gw, gy + gh);
    grd.addColorStop(0, '#1a1238'); grd.addColorStop(0.5, '#33205c'); grd.addColorStop(1, '#1a1238');
    fillRR(c, gx, gy, gw, gh, 8, '#1a1238');
    c.save(); rr(c, gx, gy, gw, gh, 8); c.clip();
    c.fillStyle = grd; c.fillRect(gx, gy, gw, gh);
    /* 반복 텍스트 패턴 */
    c.save();
    c.translate(gx + gw / 2, gy + gh / 2); c.rotate(-0.35);
    c.font = fontSmall(9); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = 'rgba(242,201,94,0.30)';
    for (var yy = -gh; yy < gh; yy += 24) {
      for (var xx = -gw; xx < gw; xx += 92) {
        c.fillText('★ AWARDS ★', xx, yy);
      }
    }
    c.restore();
    /* 중앙 스포트라이트 */
    var rg = c.createRadialGradient(gx + gw / 2, gy + gh * 0.42, 4, gx + gw / 2, gy + gh * 0.42, 78);
    rg.addColorStop(0, 'rgba(255,238,170,0.35)'); rg.addColorStop(1, 'rgba(255,238,170,0)');
    c.fillStyle = rg; c.fillRect(gx, gy, gw, gh);
    /* 카메라 아이콘 */
    var ccx = gx + gw / 2, ccy = gy + gh * 0.44;
    fillRR(c, ccx - 26, ccy - 14, 52, 32, 6, p.gold);
    fillRR(c, ccx - 12, ccy - 21, 24, 10, 4, p.goldL);
    c.fillStyle = '#1a1238'; c.beginPath(); c.arc(ccx, ccy + 2, 10, 0, Math.PI * 2); c.fill();
    c.fillStyle = p.goldL; c.beginPath(); c.arc(ccx, ccy + 2, 5, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff8e6'; c.fillRect(ccx + 12, ccy - 10, 6, 5);
    c.restore();
    /* 골드 프레임 */
    strokeRR(c, gx, gy, gw, gh, 8, p.gold, 3.5);
    strokeRR(c, gx + 4, gy + 4, gw - 8, gh - 8, 6, p.goldD, 1.2);
    /* 전구 점등 */
    for (var i = 0; i < 12; i++) {
      var bx = gx + 10 + i * ((gw - 20) / 11);
      var tw = 0.5 + 0.5 * Math.sin(tSec * 2.1 + i * 0.8);
      c.fillStyle = tw > 0.66 ? '#fffdf0' : p.goldL;
      c.beginPath(); c.arc(bx, gy + 6, 2.6, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(bx, gy + gh - 6, 2.6, 0, Math.PI * 2); c.fill();
    }
    /* 라벨 */
    fillRR(c, gx + gw / 2 - 40, gy + gh - 30, 80, 20, 8, 'rgba(10,7,22,0.82)');
    strokeRR(c, gx + gw / 2 - 40, gy + gh - 30, 80, 20, 8, p.gold, 1.4);
    c.font = fontSmall(10.5); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = p.goldL; c.fillText(t('map.sign.photo'), gx + gw / 2, gy + gh - 19);
  }

  /* ── 연단 + 황금 트로피 ── */
  function drawPodium(c, tNow) {
    var b = PODIUM, p = pal;
    var tSec = tNow / 1000;
    ellipse(c, 480, b.y + b.h + 4, 42, 8, 'rgba(0,0,0,0.4)');
    /* 몸통 */
    c.beginPath();
    c.moveTo(454, 338); c.lineTo(506, 338); c.lineTo(514, 382); c.lineTo(446, 382); c.closePath();
    c.fillStyle = p.wood; c.fill();
    c.strokeStyle = p.gold; c.lineWidth = 2.5; c.stroke();
    c.fillStyle = p.woodL; c.fillRect(462, 342, 8, 34);
    /* 상판 */
    c.beginPath();
    c.moveTo(448, 320); c.lineTo(512, 320); c.lineTo(506, 338); c.lineTo(454, 338); c.closePath();
    c.fillStyle = p.woodL; c.fill();
    c.strokeStyle = p.gold; c.lineWidth = 2.5; c.stroke();
    /* 엠블럼 별 */
    c.fillStyle = p.gold; starPath(c, 480, 360, 5, 10, 4.5); c.fill();
    c.fillStyle = p.goldL; starPath(c, 480, 360, 5, 4.5, 2); c.fill();
    /* 황금 트로피 */
    var tx = 480, ty = 320;
    var shine = 0.75 + 0.25 * Math.sin(tSec * 2.2);
    c.save();
    c.fillStyle = p.goldD;
    fillRR(c, tx - 18, ty - 8, 36, 8, 2, p.goldD);
    fillRR(c, tx - 12, ty - 14, 24, 6, 2, p.gold);
    c.fillRect(tx - 3, ty - 28, 6, 14);
    /* 컵 */
    c.beginPath();
    c.moveTo(tx - 18, ty - 62); c.lineTo(tx + 18, ty - 62);
    c.quadraticCurveTo(tx + 17, ty - 30, tx, ty - 26);
    c.quadraticCurveTo(tx - 17, ty - 30, tx - 18, ty - 62);
    c.closePath();
    var gg = c.createLinearGradient(tx - 18, 0, tx + 18, 0);
    gg.addColorStop(0, p.goldD); gg.addColorStop(0.35, p.goldL); gg.addColorStop(0.65, p.gold); gg.addColorStop(1, p.goldD);
    c.fillStyle = gg; c.fill();
    c.strokeStyle = p.goldL; c.lineWidth = 1.5; c.stroke();
    /* 손잡이 */
    c.strokeStyle = p.gold; c.lineWidth = 3.2;
    c.beginPath(); c.arc(tx - 19, ty - 50, 9, Math.PI * 0.5, Math.PI * 1.5); c.stroke();
    c.beginPath(); c.arc(tx + 19, ty - 50, 9, -Math.PI * 0.5, Math.PI * 0.5); c.stroke();
    /* 반짝임 */
    c.fillStyle = 'rgba(255,255,255,' + (0.55 * shine) + ')';
    c.fillRect(tx - 10, ty - 57, 4, 16);
    c.fillStyle = '#fffdf0'; c.globalAlpha = shine;
    starPath(c, tx + 22, ty - 68, 4, 7, 2.5); c.fill();
    c.globalAlpha = 1;
    c.restore();
  }

  /* ────────────────────────────── 캐릭터 그리기 ────────────────────────────── */
  function drawNameTag(c, name, x, y) {
    name = String(name || '').slice(0, 12);
    c.font = fontPx(13, 700);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    var w = Math.min(200, c.measureText(name).width + 18);
    fillRR(c, x - w / 2, y - 10, w, 20, 8, 'rgba(10,7,22,0.82)');
    strokeRR(c, x - w / 2, y - 10, w, 20, 8, 'rgba(242,201,94,0.55)', 1.2);
    c.fillStyle = '#fff6e2';
    c.fillText(ellipsize(c, name, w - 12), x, y + 1);
  }
  function drawBubble(c, text, x, bottomY, accent) {
    text = String(text || '');
    if (!text) return;
    c.font = fontPx(13, 400);
    var maxW = 230;
    var lines = wrapLines(c, text, maxW, 3);
    var tw = 0;
    for (var i = 0; i < lines.length; i++) tw = Math.max(tw, c.measureText(lines[i]).width);
    var bw = Math.min(maxW + 22, tw + 22);
    var bh = lines.length * 17 + 14;
    var bx = x - bw / 2, by = bottomY - bh - 8;
    /* 그림자 */
    fillRR(c, bx + 2, by + 3, bw, bh, 10, 'rgba(0,0,0,0.28)');
    fillRR(c, bx, by, bw, bh, 10, accent ? '#fff1c4' : '#fff8e6');
    strokeRR(c, bx, by, bw, bh, 10, accent ? pal.goldD : '#2a1a10', 2);
    /* 꼬리 */
    c.beginPath();
    c.moveTo(x - 7, by + bh - 1);
    c.lineTo(x + 7, by + bh - 1);
    c.lineTo(x, by + bh + 8);
    c.closePath();
    c.fillStyle = accent ? '#fff1c4' : '#fff8e6'; c.fill();
    c.strokeStyle = accent ? pal.goldD : '#2a1a10'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x - 7, by + bh); c.lineTo(x, by + bh + 8); c.lineTo(x + 7, by + bh); c.stroke();
    c.fillStyle = '#2a1a10'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (var k = 0; k < lines.length; k++) {
      c.fillText(lines[k], x, by + 7 + 8.5 + k * 17);
    }
  }
  function visibleWorldRect(margin) {
    var hw = (vw / zoom) / 2 + (margin || 0), hh = (vh / zoom) / 2 + (margin || 0);
    return { x0: cam.x - hw, y0: cam.y - hh, x1: cam.x + hw, y1: cam.y + hh };
  }
  function inVisible(x, y, vr, marginY) {
    var m = marginY || 90;
    return x > vr.x0 - 60 && x < vr.x1 + 60 && y > vr.y0 - m && y < vr.y1 + m;
  }

  function drawHeldCup(c, x, y, dir, drinkState) {
    if (!drinkState || !drinkState.id) return;
    var offX = dir === 'left' ? -19 : 19;
    var cx = x + offX, baseY = y - 18;
    fillRR(c, cx - 7, baseY - 17, 14, 18, 3, 'rgba(12,8,26,0.35)');
    drawDrinkCup(c, drinkState.id, cx, baseY, 11, 17, drinkState.pct, true);
  }

  function drawPlayerEntity(c) {
    var p = player;
    if (p.seat) {
      var seat = seatById(p.seat);
      if (seat) {
        drawChairCushion(c, seat);
        var sw = p.sway > 0 ? Math.sin(p.walk) * SWAY_AMP * p.sway : 0;
        c.save();
        c.beginPath(); c.rect(seat.sx - 30, seat.sy - 82, 60, 56); c.clip();
        c.translate(seat.sx, seat.sy - 6);
        c.rotate(sw);
        c.imageSmoothingEnabled = false;
        drawSpriteFrame(c, spriteImgs[profile.avatar] || spriteImgs.nekonin001, 0, 0, 'up', 1, SPRITE_SCALE);
        c.restore();
        drawChairBack(c, seat);
        drawHeldCup(c, seat.sx, seat.sy - 4, 'up', drink);
        return;
      }
    }
    /* 그림자 */
    ellipse(c, p.x, p.y + 1, 19, 6, 'rgba(0,0,0,0.35)');
    var sway = p.moving ? Math.sin(p.walk) * SWAY_AMP * p.sway : 0;
    var col = p.moving ? ((Math.floor(p.walk * 1.1) % 2 === 0) ? 0 : 2) : 1;
    c.save();
    c.translate(p.x, p.y - 2);
    c.rotate(sway);
    c.imageSmoothingEnabled = false;
    var ok = drawSpriteFrame(c, spriteImgs[profile.avatar] || spriteImgs.nekonin001, 0, 0, p.dir, col, SPRITE_SCALE);
    if (!ok) { fillRR(c, -16, -48, 32, 48, 8, pal.gold); }
    c.restore();
    drawHeldCup(c, p.x, p.y, p.dir, drink);
  }

  function drawPeerEntity(c, pb) {
    var seat = pb.seat ? seatById(pb.seat) : null;
    if (seat) {
      drawChairCushion(c, seat);
      var sw0 = pb.sway > 0 ? Math.sin(pb.walk) * SWAY_AMP * pb.sway : 0;
      c.save();
      c.beginPath(); c.rect(seat.sx - 30, seat.sy - 82, 60, 56); c.clip();
      c.translate(seat.sx, seat.sy - 6); c.rotate(sw0);
      c.imageSmoothingEnabled = false;
      drawSpriteFrame(c, spriteImgs[pb.avatar] || spriteImgs.nekonin001, 0, 0, 'up', 1, SPRITE_SCALE);
      c.restore();
      drawChairBack(c, seat);
      drawHeldCup(c, seat.sx, seat.sy - 4, 'up', pb.drink || null);
      return;
    }
    ellipse(c, pb.x, pb.y + 1, 19, 6, 'rgba(0,0,0,0.35)');
    var sway = pb.moving ? Math.sin(pb.walk) * SWAY_AMP * pb.sway : 0;
    var col = pb.moving ? ((Math.floor(pb.walk * 1.1) % 2 === 0) ? 0 : 2) : 1;
    c.save();
    c.translate(pb.x, pb.y - 2);
    c.rotate(sway);
    c.imageSmoothingEnabled = false;
    var ok = drawSpriteFrame(c, spriteImgs[pb.avatar] || spriteImgs.nekonin001, 0, 0, pb.dir, col, SPRITE_SCALE);
    if (!ok) fillRR(c, -16, -48, 32, 48, 8, pal.gold);
    c.restore();
    drawHeldCup(c, pb.x, pb.y, pb.dir, pb.drink || null);
  }

  function drawEntitiesOverlays(c) {
    var vr = visibleWorldRect(20);
    overlayDrawn = 0; overlayCulled = 0;
    /* 나 */
    var p = player;
    if (inVisible(p.x, p.y, vr, 110)) {
      overlayDrawn++;
      var myName = profile.nickname || t('ticket.guest');
      var nameY, bubbleBottom;
      if (p.seat) {
        var s = seatById(p.seat);
        nameY = s ? s.sy - 92 : p.y - 86;
        bubbleBottom = nameY - 14;
      } else {
        nameY = p.y - 78;
        bubbleBottom = nameY - 14;
      }
      drawNameTag(c, myName, p.x, nameY);
      var now = Date.now();
      if (p.bubble && now - p.bubbleAt < 6000) drawBubble(c, p.bubble, p.x, bubbleBottom, false);
      if (p.speech && now < p.speechUntil) drawBubble(c, p.speech, p.x, bubbleBottom, true);
    } else overlayCulled++;
    /* 다른 접속자 */
    peers.forEach(function (pb) {
      if (!inVisible(pb.x, pb.y, vr, 110)) { overlayCulled++; return; }
      overlayDrawn++;
      var ny, bb;
      if (pb.seat) {
        var st = seatById(pb.seat);
        ny = st ? st.sy - 92 : pb.y - 86; bb = ny - 14;
      } else { ny = pb.y - 78; bb = ny - 14; }
      drawNameTag(c, pb.nick || '손님', pb.x, ny);
      if (pb.bubble && Date.now() - pb.bubbleAt < 6000) drawBubble(c, pb.bubble, pb.x, bb, false);
    });
    /* 연단 수상 소감 말풍선 */
    if (podiumSpeech && Date.now() < podiumSpeech.until) {
      drawBubble(c, podiumSpeech.text, 480, 268, true);
    }
  }

  function drawConfetti(c) {
    for (var i = 0; i < confetti.length; i++) {
      var p = confetti[i];
      var a = Math.min(1, p.life / 0.6);
      c.save();
      c.globalAlpha = a;
      c.translate(p.x, p.y); c.rotate(p.rot);
      c.fillStyle = p.color;
      if (p.shape === 1) { c.beginPath(); c.arc(0, 0, p.w * 0.5, 0, Math.PI * 2); c.fill(); }
      else c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * (0.5 + 0.5 * Math.abs(Math.cos(p.rot))));
      c.restore();
    }
  }

  /* ────────────────────────────── 맵 렌더 ────────────────────────────── */
  function resizeMapCanvas() {
    if (!dom.mapCanvas) return;
    var cw = window.innerWidth || 390, ch = window.innerHeight || 844;
    vw = cw; vh = ch;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    dom.mapCanvas.width = Math.round(cw * dpr);
    dom.mapCanvas.height = Math.round(ch * dpr);
    zoom = clamp(Math.max(cw / W, ch / H), 0.72, 1.15);
  }
  function computeCamera() {
    var viewW = vw / zoom, viewH = vh / zoom;
    var cx, cy;
    cx = clamp(player.x, viewW / 2 - CAM_PAD, W - viewW / 2 + CAM_PAD);
    cy = clamp(player.y - 30, viewH / 2 - CAM_PAD, H - viewH / 2 + CAM_PAD);
    if (viewW > W + CAM_PAD * 2) cx = W / 2;
    if (viewH > H + CAM_PAD * 2) cy = H / 2;
    cam.x = cx; cam.y = cy;
  }
  function drawMap(tNow) {
    var c = dom.mapCanvas.getContext('2d', { willReadFrequently: true });
    if (!c) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.imageSmoothingEnabled = false;
    /* 배경 */
    c.fillStyle = pal.bg; c.fillRect(0, 0, vw, vh);
    computeCamera();
    c.save();
    c.translate(vw / 2, vh / 2);
    c.scale(zoom, zoom);
    c.translate(-cam.x, -cam.y);
    /* 접지 레이어 */
    if (groundCanvas) c.drawImage(groundCanvas, 0, 0, W, H);
    /* 무대 (배경 레이어) */
    drawStageDynamic(c, tNow);
    /* Y-sort 오브젝트 + 캐릭터 (footY 기준) */
    var list = [];
    var occ = occupiedSeatIds();
    SEATS.forEach(function (s) {
      if (!occ[s.id]) list.push({ footY: s.sy, draw: function () { drawChair(c, s); } });
    });
    list.push({ footY: GB_BOARD.y + GB_BOARD.h - 6, draw: function () { drawGuestbookBoard(c); } });
    list.push({ footY: PHOTO_WALL.y + PHOTO_WALL.h - 6, draw: function () { drawPhotoWall(c, tNow); } });
    list.push({ footY: PODIUM.y + PODIUM.h + 2, draw: function () { drawPodium(c, tNow); } });
    list.push({ footY: BAR.y + BAR.h, draw: function () { drawBar(c); } });
    list.push({ footY: GIFT.y + GIFT.h, draw: function () { drawGiftDesk(c, tNow); } });
    peers.forEach(function (pb) {
      list.push({ footY: pb.seat ? pb.y + 2 : pb.y, draw: function () { drawPeerEntity(c, pb); } });
    });
    list.push({ footY: player.seat ? player.y + 3 : player.y, draw: function () { drawPlayerEntity(c); } });
    list.sort(function (a, b) { return a.footY - b.footY; });
    for (var i = 0; i < list.length; i++) list[i].draw();
    /* 컨페티 (월드 좌표) */
    drawConfetti(c);
    /* 스포트라이트 빔 (캐릭터 위로 은은하게) */
    drawSpotlights(c, tNow);
    /* 이름표 · 말풍선 (시야 컬링) */
    drawEntitiesOverlays(c);
    /* 화면 밖 어두운 비네트 */
    c.restore();
    var vg = c.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.42, vw / 2, vh / 2, Math.max(vw, vh) * 0.78);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.34)');
    c.fillStyle = vg; c.fillRect(0, 0, vw, vh);
  }

  /* ────────────────────────────── 로비 렌더 ────────────────────────────── */
  function drawLobby(tNow) {
    var cv = dom.lobbyCanvas;
    if (!cv) return;
    var cw = window.innerWidth, ch = window.innerHeight;
    var d2 = Math.min(window.devicePixelRatio || 1, 2);
    if (lobbySize.w !== cw || lobbySize.h !== ch || lobbySize.dpr !== d2) {
      cv.width = Math.round(cw * d2); cv.height = Math.round(ch * d2);
      lobbySize = { w: cw, h: ch, dpr: d2 };
    }
    var c = cv.getContext('2d', { willReadFrequently: true });
    if (!c) return;
    c.setTransform(d2, 0, 0, d2, 0, 0);
    c.imageSmoothingEnabled = false;
    var p = pal;
    var tSec = tNow / 1000;
    /* 배경 그라디언트 */
    var bg = c.createLinearGradient(0, 0, 0, ch);
    bg.addColorStop(0, p.sky);
    bg.addColorStop(0.55, p.sky2);
    bg.addColorStop(1, p.bg);
    c.fillStyle = bg; c.fillRect(0, 0, cw, ch);
    /* 별 */
    for (var si = 0; si < 70; si++) {
      var sx = ((si * 7919) % 1000) / 1000 * cw;
      var sy = ((si * 104729) % 1000) / 1000 * ch * 0.72;
      var tw = 0.35 + 0.65 * Math.abs(Math.sin(tSec * (0.7 + (si % 5) * 0.22) + si));
      var sr = (si % 7 === 0) ? 2.2 : 1.2;
      c.fillStyle = 'rgba(255,238,190,' + (0.25 + tw * 0.6) + ')';
      c.fillRect(sx, sy, sr, sr);
    }
    /* 무대 아치 */
    var aw = Math.min(cw * 0.9, 640);
    var ax = (cw - aw) / 2;
    var aTop = Math.max(30, ch * 0.065);
    var aH = Math.min(ch * 0.60, 560);
    var archBottom = aTop + aH;
    var archR = aw / 2;
    /* v1.1 · 트로피 배치(trBase·trSc)를 여기서 먼저 계산해
       아래 트로피 그리기와 로비 콘텐츠 안전영역(padding)이 같은 값을 쓰게 한다.
       로비 콘텐츠는 발랑스(아치 상단 띠) 아래 ~ 트로피 꼭대기 위에만 놓아
       390 폭에서도 하단 트로피가 안내 문구·입장 버튼과 겹치지 않는다. */
    var trBase = archBottom - 24;
    var trSc = Math.min(1, aw / 640);
    var trTop = trBase - 86 * trSc;
    var safeTop = Math.round(aTop + 48 + 12);
    var safeBottom = Math.max(0, Math.round(ch - (trTop - 12)));
    if (dom.lobbyInner && (lobbySafe.top !== safeTop || lobbySafe.bottom !== safeBottom || lobbySafe.ch !== ch)) {
      lobbySafe = { top: safeTop, bottom: safeBottom, ch: ch };
      dom.lobbyInner.style.paddingTop = safeTop + 'px';
      dom.lobbyInner.style.paddingBottom = safeBottom + 'px';
    }
    /* 무대 벽 하이라이트 */
    var wallG = c.createRadialGradient(cw / 2, aTop + aH * 0.45, 20, cw / 2, aTop + aH * 0.45, aw * 0.75);
    wallG.addColorStop(0, 'rgba(' + p.beam + ',0.26)');
    wallG.addColorStop(0.55, 'rgba(' + p.beam + ',0.06)');
    wallG.addColorStop(1, 'rgba(' + p.beam + ',0)');
    c.fillStyle = wallG; c.fillRect(0, 0, cw, ch * 0.8);
    /* 바닥 (아래쪽) */
    var floorY = archBottom - 6;
    var flG = c.createLinearGradient(0, floorY, 0, ch);
    flG.addColorStop(0, p.floor); flG.addColorStop(1, p.bg);
    c.fillStyle = flG; c.fillRect(0, floorY, cw, ch - floorY);
    c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(0, floorY, cw, 2);
    /* 레드카펫 (아래로 퍼지는 사다리꼴) */
    var chHalf = Math.max(34, Math.min(cw * 0.2, 110));
    var carpetGrad = c.createLinearGradient(0, floorY, 0, ch);
    carpetGrad.addColorStop(0, p.carpetD); carpetGrad.addColorStop(1, p.carpet);
    c.beginPath();
    c.moveTo(cw / 2 - chHalf * 0.72, floorY);
    c.lineTo(cw / 2 + chHalf * 0.72, floorY);
    c.lineTo(cw / 2 + chHalf, ch);
    c.lineTo(cw / 2 - chHalf, ch);
    c.closePath(); c.fillStyle = carpetGrad; c.fill();
    c.strokeStyle = p.carpetTrim; c.lineWidth = 3; c.stroke();
    c.beginPath();
    c.moveTo(cw / 2 - chHalf * 0.72 + 8, floorY);
    c.lineTo(cw / 2 - chHalf + 10, ch);
    c.moveTo(cw / 2 + chHalf * 0.72 - 8, floorY);
    c.lineTo(cw / 2 + chHalf - 10, ch);
    c.strokeStyle = 'rgba(232,192,92,0.55)'; c.lineWidth = 1.5; c.stroke();
    /* 골드 로프 스탠션 (좌우 2쌍) */
    [[0.55, 1.0], [0.82, 1.16]].forEach(function (f) {
      var py = floorY + (ch - floorY) * f[0];
      var pxL = cw / 2 - chHalf * f[1] - 16;
      var pxR = cw / 2 + chHalf * f[1] + 16;
      [pxL, pxR].forEach(function (px) {
        var sc = 0.7 + f[0] * 0.5;
        ellipse(c, px, py + 2, 12 * sc, 4 * sc, 'rgba(0,0,0,0.4)');
        c.fillStyle = p.gold; c.fillRect(px - 2.5 * sc, py - 36 * sc, 5 * sc, 36 * sc);
        c.fillStyle = p.goldL; c.beginPath(); c.arc(px, py - 40 * sc, 6 * sc, 0, Math.PI * 2); c.fill();
        c.fillStyle = p.goldD; c.fillRect(px - 8 * sc, py - 2 * sc, 16 * sc, 4 * sc);
      });
      /* 로프 */
      c.strokeStyle = p.gold; c.lineWidth = 3;
      c.beginPath();
      c.moveTo(pxL, py - 34 * (0.7 + f[0] * 0.5));
      c.quadraticCurveTo(cw / 2 - chHalf * f[1] * 0.5, py - 14, cw / 2 - chHalf * f[1] * 0.24, py - 8);
      c.stroke();
      c.beginPath();
      c.moveTo(pxR, py - 34 * (0.7 + f[0] * 0.5));
      c.quadraticCurveTo(cw / 2 + chHalf * f[1] * 0.5, py - 14, cw / 2 + chHalf * f[1] * 0.24, py - 8);
      c.stroke();
    });
    /* 아치 내부 (둥근 상단 직사각형) */
    function archPath() {
      c.beginPath();
      c.moveTo(ax, archBottom);
      c.lineTo(ax, aTop + archR * 0.72);
      c.quadraticCurveTo(ax, aTop, cw / 2, aTop);
      c.quadraticCurveTo(ax + aw, aTop, ax + aw, aTop + archR * 0.72);
      c.lineTo(ax + aw, archBottom);
      c.closePath();
    }
    c.save();
    archPath(); c.clip();
    /* 아치 내부 배경 */
    var inG = c.createLinearGradient(0, aTop, 0, archBottom);
    inG.addColorStop(0, '#0b0719'); inG.addColorStop(0.7, p.wall); inG.addColorStop(1, p.wall2);
    c.fillStyle = inG; c.fillRect(ax, aTop, aw, aH);
    /* 좌우 커튼 */
    var cwCurtain = aw * 0.20;
    drawCurtain(c, ax, aTop + 10, cwCurtain, aH - 10, 'L', tSec);
    drawCurtain(c, ax + aw - cwCurtain, aTop + 10, cwCurtain, aH - 10, 'R', tSec);
    /* 상단 발랑스 */
    c.fillStyle = p.valance; c.fillRect(ax, aTop, aw, 44);
    c.fillStyle = p.curtainD;
    for (var vx = ax + cwCurtain * 0.4; vx < ax + aw - cwCurtain * 0.4; vx += 40) {
      c.beginPath(); c.arc(vx + 20, aTop + 44, 20, 0, Math.PI); c.fill();
    }
    c.fillStyle = p.curtainTrim; c.fillRect(ax, aTop + 44, aw, 4);
    /* 스포트라이트 빔 2개 (교차) */
    c.globalCompositeOperation = 'lighter';
    [[ax + aw * 0.22, 0.5], [ax + aw * 0.78, -0.5]].forEach(function (b, i) {
      var ang = Math.PI / 2 + b[1] * 0.55 + Math.sin(tSec * 0.5 + i * 2) * 0.16;
      var len = aH * 0.95;
      var ex = b[0] + Math.cos(ang) * len, ey = aTop + 30 + Math.sin(ang) * len;
      var grd = c.createLinearGradient(b[0], aTop + 20, ex, ey);
      grd.addColorStop(0, 'rgba(' + p.beam + ',0.34)');
      grd.addColorStop(1, 'rgba(' + p.beam + ',0)');
      c.fillStyle = grd;
      c.beginPath();
      c.moveTo(b[0] - 4, aTop + 20); c.lineTo(b[0] + 4, aTop + 20);
      c.lineTo(ex + 72, ey); c.lineTo(ex - 72, ey); c.closePath(); c.fill();
    });
    c.globalCompositeOperation = 'source-over';
    /* 무대 바닥 라인 */
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(ax, archBottom - 54, aw, 54);
    c.fillStyle = p.gold; c.globalAlpha = 0.7; c.fillRect(ax, archBottom - 54, aw, 2.5); c.globalAlpha = 1;
    /* 트로피 실루엣 (아치 아래 중앙) — trBase·trSc 는 위(아치 계산부)에서 구함 */
    var trX = cw / 2;
    c.save(); c.translate(trX, trBase); c.scale(trSc, trSc);
    fillRR(c, -24, -8, 48, 8, 2, p.goldD);
    fillRR(c, -16, -18, 32, 8, 2, p.gold);
    c.fillRect(-4, -40, 8, 22);
    c.beginPath(); c.moveTo(-24, -86); c.lineTo(24, -86); c.quadraticCurveTo(23, -44, 0, -38); c.quadraticCurveTo(-23, -44, -24, -86); c.closePath();
    var tG = c.createLinearGradient(-24, 0, 24, 0);
    tG.addColorStop(0, p.goldD); tG.addColorStop(0.4, p.goldL); tG.addColorStop(0.7, p.gold); tG.addColorStop(1, p.goldD);
    c.fillStyle = tG; c.fill();
    c.strokeStyle = p.gold; c.lineWidth = 4;
    c.beginPath(); c.arc(-25, -70, 12, Math.PI * 0.5, Math.PI * 1.5); c.stroke();
    c.beginPath(); c.arc(25, -70, 12, -Math.PI * 0.5, Math.PI * 0.5); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(-14, -80, 5, 22);
    c.restore();
    /* 아치 내부 어둡게 (글자 가독성) */
    var dk = c.createLinearGradient(0, aTop, 0, archBottom);
    dk.addColorStop(0, 'rgba(6,4,14,0.30)'); dk.addColorStop(0.55, 'rgba(6,4,14,0.48)'); dk.addColorStop(1, 'rgba(6,4,14,0.2)');
    c.fillStyle = dk; c.fillRect(ax, aTop, aw, aH);
    c.restore();
    /* 아치 테두리 골드 + 전구 */
    archPath();
    c.strokeStyle = p.gold; c.lineWidth = 7; c.stroke();
    archPath();
    c.strokeStyle = 'rgba(255,240,200,0.5)'; c.lineWidth = 1.5; c.stroke();
    /* 아치 둘레 전구: 좌우 기둥 + 상단 곡선 */
    var bulbCount = 0;
    function bulb(x, y) {
      var tw = 0.5 + 0.5 * Math.sin(tSec * 2.6 + bulbCount * 0.7);
      c.fillStyle = 'rgba(' + p.beam + ',' + (0.14 + 0.2 * tw) + ')';
      c.beginPath(); c.arc(x, y, 12, 0, Math.PI * 2); c.fill();
      c.fillStyle = tw > 0.7 ? '#fffdf0' : p.goldL;
      c.beginPath(); c.arc(x, y, 4.2, 0, Math.PI * 2); c.fill();
      bulbCount++;
    }
    for (var by = archBottom - 14; by > aTop + archR * 0.72; by -= 30) { bulb(ax, by); bulb(ax + aw, by); }
    for (var ba = 0; ba <= 24; ba++) {
      var ang2 = Math.PI + (ba / 24) * Math.PI;
      var bx2 = cw / 2 + Math.cos(ang2) * (aw / 2);
      var by2 = aTop + archR * 0.72 + Math.sin(ang2) * archR * 0.72;
      bulb(bx2, by2);
    }
    /* 아치 주변 별 반짝임 */
    [[0.1, 0.22], [0.9, 0.2], [0.06, 0.5], [0.94, 0.48], [0.2, 0.09], [0.82, 0.1]].forEach(function (pt, i) {
      var tw2 = 0.4 + 0.6 * Math.abs(Math.sin(tSec * 1.7 + i * 1.3));
      c.fillStyle = 'rgba(255,238,190,' + (0.35 + tw2 * 0.5) + ')';
      starPath(c, cw * pt[0], ch * pt[1], 4, 6 + tw2 * 4, 2.5); c.fill();
    });
    /* 바닥 입자 반짝 */
    for (var g = 0; g < 14; g++) {
      var gx = ((g * 3571) % 1000) / 1000 * cw;
      var gy = floorY + 20 + ((g * 7919) % 1000) / 1000 * (ch - floorY - 40);
      var tw3 = 0.2 + 0.7 * Math.abs(Math.sin(tSec * 1.4 + g * 0.9));
      c.fillStyle = 'rgba(255,238,190,' + (tw3 * 0.6) + ')';
      c.fillRect(gx, gy, 2.5, 2.5);
    }
  }

  /* ────────────────────────────── 이동 / 업데이트 ────────────────────────────── */
  function setWalkTarget(tx, ty) {
    var pt = nearestWalkable(tx, ty, PLAYER_R);
    if (!pt) { showToast(t('toast.cantWalk')); return false; }
    walkTarget = { x: pt.x, y: pt.y };
    return true;
  }
  function updateMap(dt, tNow) {
    var p = player;
    var ix = 0, iy = 0;
    if (keys.left) ix -= 1;
    if (keys.right) ix += 1;
    if (keys.up) iy -= 1;
    if (keys.down) iy += 1;
    if (ix || iy) {
      if (p.seat) standUp(true);
      walkTarget = null; pendingHotspot = null;
    }
    var moving = false;
    if (!ix && !iy && walkTarget && !p.seat) {
      var dx = walkTarget.x - p.x, dy = walkTarget.y - p.y;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 5) {
        walkTarget = null;
        if (pendingHotspot) {
          var hsId = pendingHotspot; pendingHotspot = null;
          triggerHotspot(hsId);
        }
      } else {
        ix = dx / dist; iy = dy / dist;
      }
    }
    var len = Math.sqrt(ix * ix + iy * iy);
    if (len > 1) { ix /= len; iy /= len; len = 1; }
    if (len > 0.01 && !p.seat) {
      var stepX = ix * PLAYER_SPEED * dt, stepY = iy * PLAYER_SPEED * dt;
      var movedX = false, movedY = false;
      if (Math.abs(stepX) > 0.0001) {
        if (canStand(p.x + stepX, p.y, PLAYER_R)) { p.x += stepX; movedX = true; }
      }
      if (Math.abs(stepY) > 0.0001) {
        if (canStand(p.x, p.y + stepY, PLAYER_R)) { p.y += stepY; movedY = true; }
      }
      moving = movedX || movedY;
      if (!moving && walkTarget) {
        /* 막히면 목표 취소 */
        if (pendingHotspot) { pendingHotspot = null; showToast(t('toast.cantWalk')); }
        walkTarget = null;
      }
      if (Math.abs(ix) > 0.08 || Math.abs(iy) > 0.08) {
        if (Math.abs(iy) >= Math.abs(ix) * 1.05) p.dir = iy > 0 ? 'down' : 'up';
        else p.dir = ix > 0 ? 'right' : 'left';
      }
    }
    p.moving = moving;
    if (moving) {
      p.walk += dt * 10;
      p.sway = Math.min(1, p.sway + dt * 4.2);
      if (window.AwardsOnline && window.AwardsOnline.updatePos) window.AwardsOnline.updatePos(p.x, p.y, p.dir);
    } else {
      p.walk = 0;
      p.sway = Math.max(0, p.sway - dt * 5);
    }
    /* 다른 접속자 보간 이동 (280px/s) */
    for (var i = 0; i < peers.length; i++) {
      var pb = peers[i];
      if (pb.seat) {
        var st = seatById(pb.seat);
        if (st) { pb.x = st.sx; pb.y = st.sy; pb.dir = 'up'; }
        pb.moving = false;
        pb.sway = Math.max(0, pb.sway - dt * 5);
        continue;
      }
      var ddx = pb.tx - pb.x, ddy = pb.ty - pb.y;
      var dd = Math.sqrt(ddx * ddx + ddy * ddy);
      if (dd > 1.2) {
        var stp = PEER_SPEED * dt;
        if (dd <= stp) { pb.x = pb.tx; pb.y = pb.ty; }
        else { pb.x += ddx / dd * stp; pb.y += ddy / dd * stp; }
        pb.moving = true;
        if (Math.abs(ddx) > 0.5 || Math.abs(ddy) > 0.5) {
          if (Math.abs(ddy) >= Math.abs(ddx) * 1.05) pb.dir = ddy > 0 ? 'down' : 'up';
          else pb.dir = ddx > 0 ? 'right' : 'left';
        }
        pb.walk += dt * 10;
        pb.sway = Math.min(1, pb.sway + dt * 4);
      } else {
        pb.x = pb.tx; pb.y = pb.ty;
        pb.moving = false;
        pb.sway = Math.max(0, pb.sway - dt * 5);
        if (pb.payloadDir) pb.dir = pb.payloadDir;
      }
    }
    updateConfetti(dt);
    if (p.speech && Date.now() > p.speechUntil) p.speech = '';
    updateCtxPill();
  }

  /* ────────────────────────────── 상호작용 ────────────────────────────── */
  function dist(ax, ay, bx, by) { return Math.sqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by)); }

  function nearestSeatAt(x, y) {
    for (var i = 0; i < SEATS.length; i++) {
      var s = SEATS[i];
      if (x >= s.sx - 30 && x <= s.sx + 30 && y >= s.sy - 56 && y <= s.sy + 8) return s;
    }
    return null;
  }
  function nearestReachableSeat() {
    var best = null, bd = 1e9;
    for (var i = 0; i < SEATS.length; i++) {
      var s = SEATS[i];
      var d = dist(player.x, player.y, s.sx, s.sy + 26);
      if (d < bd) { bd = d; best = s; }
    }
    return { seat: best, d: bd };
  }

  function updateCtxPill() {
    var nextKey = '', nextLabel = '', nextAct = '';
    var modalOpen = modalState.open != null;
    if (currentScreen === 'map' && !modalOpen) {
      if (player.seat) {
        nextAct = 'stand'; nextLabel = t('ctx.stand'); nextKey = 'stand';
      } else {
        var bestH = null, bestD = 1e9;
        for (var i = 0; i < HOTSPOT_ORDER.length; i++) {
          var hs = HOTSPOTS[HOTSPOT_ORDER[i]];
          var d = dist(player.x, player.y, hs.usePt.x, hs.usePt.y);
          if (d <= INTERACT_REACH && d < bestD) { bestD = d; bestH = hs; }
        }
        if (bestH) {
          nextAct = 'hotspot:' + bestH.id;
          nextLabel = bestH.id === 'podium' ? t('ctx.speech') : t(bestH.ctxKey);
          nextKey = nextAct;
        } else {
          var sr = nearestReachableSeat();
          if (sr.seat && sr.d <= 50) {
            nextAct = 'seat:' + sr.seat.id;
            nextLabel = t('ctx.sit', { seat: sr.seat.id });
            nextKey = nextAct;
          }
        }
      }
    }
    if (nextKey !== ctxPillKey) {
      ctxPillKey = nextKey;
      if (!nextKey) {
        dom.ctxWrap.classList.add('hidden');
        dom.ctxBtn.dataset.act = '';
        dom.ctxBtn.textContent = '';
      } else {
        dom.ctxWrap.classList.remove('hidden');
        dom.ctxBtn.dataset.act = nextAct;
        dom.ctxBtn.textContent = nextLabel;
      }
    } else if (nextKey && dom.ctxBtn.textContent !== nextLabel) {
      dom.ctxBtn.textContent = nextLabel;
    }
  }
  function performCtxAction(act) {
    if (!act) return;
    if (act === 'stand') { standUp(); return; }
    if (act.indexOf('hotspot:') === 0) { triggerHotspot(act.slice(8)); return; }
    if (act.indexOf('seat:') === 0) { sitSeat(act.slice(5)); return; }
  }
  function walkToHotspot(id) {
    var hs = HOTSPOTS[id];
    if (!hs) return;
    if (player.seat) standUp(true);
    var pt = nearestWalkable(hs.usePt.x, hs.usePt.y, PLAYER_R);
    if (!pt) { showToast(t('toast.cantWalk')); return; }
    walkTarget = { x: pt.x, y: pt.y };
    pendingHotspot = id;
  }
  function handleMapTap(cssX, cssY) {
    if (modalState.open) return;
    var wx = (cssX - vw / 2) / zoom + cam.x;
    var wy = (cssY - vh / 2) / zoom + cam.y;
    /* 1) 대형 스크린 클릭 → 다음 부문 발표 */
    if (wx >= SCREEN_RECT.x - 8 && wx <= SCREEN_RECT.x + SCREEN_RECT.w + 8 && wy >= SCREEN_RECT.y - 8 && wy <= SCREEN_RECT.y + SCREEN_RECT.h + 8) {
      announceNextAward();
      return;
    }
    /* 2) 핫스팟 오브젝트 */
    for (var i = 0; i < HOTSPOT_ORDER.length; i++) {
      var id = HOTSPOT_ORDER[i];
      var hs = HOTSPOTS[id];
      var r = hs.rect;
      if (wx >= r.x && wx <= r.x + r.w && wy >= r.y && wy <= r.y + r.h) {
        var d = dist(player.x, player.y, hs.usePt.x, hs.usePt.y);
        if (d <= 86 && !player.seat) { triggerHotspot(id); }
        else walkToHotspot(id);
        return;
      }
    }
    /* 3) 좌석 클릭 */
    var seat = nearestSeatAt(wx, wy);
    if (seat) {
      if (player.seat === seat.id) return;
      var d2 = dist(player.x, player.y, seat.sx, seat.sy + 26);
      if (d2 <= 60 && !player.seat) { sitSeat(seat.id); }
      else {
        if (player.seat) standUp(true);
        var pt = nearestWalkable(seat.sx, seat.sy + 26, PLAYER_R);
        if (pt) { walkTarget = { x: pt.x, y: pt.y }; pendingHotspot = 'seat:' + seat.id; }
      }
      return;
    }
    /* 4) 바닥 이동 */
    if (player.seat) standUp(true);
    pendingHotspot = null;
    setWalkTarget(wx, wy);
  }
  function triggerHotspot(id) {
    if (id && id.indexOf('seat:') === 0) { sitSeat(id.slice(5)); return true; }
    if (id === 'drink') { openDrinkModal(); return true; }
    if (id === 'gift') { openGiftModal(); return true; }
    if (id === 'guestbook') { openGuestbookModal(); return true; }
    if (id === 'photo') { openPhotoModal(); return true; }
    if (id === 'podium') { acceptanceSpeech(); return true; }
    return false;
  }

  /* ────────────────────────────── 토스트 / 팝업 ────────────────────────────── */
  function showToast(msg, ms) {
    if (!dom.toast) return;
    dom.toast.textContent = msg;
    dom.toast.classList.remove('hidden');
    /* 다음 프레임에 show → 트랜지션 */
    requestAnimationFrame(function () { dom.toast.classList.add('show'); });
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      dom.toast.classList.remove('show');
      setTimeout(function () { if (!dom.toast.classList.contains('show')) dom.toast.classList.add('hidden'); }, 220);
    }, ms || 2600);
  }

  function setTheme(id) {
    if (THEME_IDS.indexOf(id) < 0) return;
    themeId = id;
    pal = PALETTES[id];
    document.documentElement.setAttribute('data-theme', id);
    lsSet(LS.theme, id);
    buildGround();
    syncThemeButtons();
    updateDrinkDock();
    hidePops();
  }
  function syncThemeButtons() {
    document.querySelectorAll('[data-theme-choice]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-theme-choice') === themeId);
    });
  }
  function setLang(id) {
    if (LANG_IDS.indexOf(id) < 0) return;
    lang = id;
    lsSet(LS.lang, id);
    applyI18n();
    hidePops();
  }
  function applyI18n() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-i18n-ph]').forEach(function (el) { el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph'))); });
    document.querySelectorAll('[data-i18n-aria]').forEach(function (el) { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))); });
    function tip(el, key) { if (!el) return; el.title = t(key); el.setAttribute('aria-label', t(key)); }
    tip(dom.lobbyThemeBtn, 'hud.theme'); tip(dom.lobbyLangBtn, 'hud.lang');
    tip(dom.themeBtn, 'hud.theme'); tip(dom.langBtn, 'hud.lang');
    tip(dom.onlineBtn, 'hud.online'); tip(dom.ticketBtn, 'hud.ticket'); tip(dom.adminBtn, 'hud.admin');
    updateAllMetaUI();
    updateDrinkDock();
    ctxPillKey = '__force__';
    updateCtxPill();
    renderPops();
  }
  function renderPops() {
    if (dom.themePopList) {
      dom.themePopList.innerHTML = THEME_IDS.map(function (id) {
        return '<button type="button" class="pop-item' + (themeId === id ? ' active' : '') + '" data-pop-theme="' + id + '" role="menuitemradio" aria-checked="' + (themeId === id) + '"><span class="flag" aria-hidden="true">' + THEME_ICON[id] + '</span><span>' + esc(t('theme.' + id)) + '</span></button>';
      }).join('');
    }
    if (dom.langPopList) {
      dom.langPopList.innerHTML = LANG_IDS.map(function (id) {
        return '<button type="button" class="pop-item' + (lang === id ? ' active' : '') + '" data-pop-lang="' + id + '" role="menuitemradio" aria-checked="' + (lang === id) + '"><span class="flag" aria-hidden="true">' + LANG_FLAG[id] + '</span><span>' + esc(t('lang.' + id)) + '</span></button>';
      }).join('');
    }
  }
  function showPop(pop) {
    hidePops();
    if (!pop) return;
    pop.classList.remove('hidden');
    var btn = pop === dom.themePop ? (currentScreen === 'lobby' ? dom.lobbyThemeBtn : dom.themeBtn) : (currentScreen === 'lobby' ? dom.lobbyLangBtn : dom.langBtn);
    if (btn) btn.setAttribute('aria-expanded', 'true');
  }
  function hidePops() {
    [dom.themePop, dom.langPop].forEach(function (p) { if (p) p.classList.add('hidden'); });
    [dom.lobbyThemeBtn, dom.lobbyLangBtn, dom.themeBtn, dom.langBtn].forEach(function (b) { if (b) b.setAttribute('aria-expanded', 'false'); });
  }
  function togglePop(pop) {
    if (!pop) return;
    if (pop.classList.contains('hidden')) showPop(pop); else hidePops();
  }

  /* ────────────────────────────── 화면 전환 ────────────────────────────── */
  function updateAllMetaUI() {
    if (!meta) return;
    if (dom.lobbyTitle) dom.lobbyTitle.textContent = meta.title;
    if (dom.lobbySubtitle) dom.lobbySubtitle.textContent = meta.subtitle;
    if (dom.hudTitle) dom.hudTitle.textContent = meta.title;
    if (dom.hudNow) dom.hudNow.textContent = '🏆 ' + currentScreenLine();
    document.title = (meta.title || '온라인 시상식') + ' · 온라인 시상식 무대';
  }
  function enterMap() {
    currentScreen = 'map';
    dom.screenLobby.classList.add('hidden');
    dom.screenMap.classList.remove('hidden');
    hidePops();
    resizeMapCanvas();
    computeCamera();
    updateAllMetaUI();
    if (window.AwardsOnline && window.AwardsOnline.refreshMe) window.AwardsOnline.refreshMe();
    ctxPillKey = '__force__';
    updateCtxPill();
  }
  function backToLobby() {
    currentScreen = 'lobby';
    dom.screenMap.classList.add('hidden');
    dom.screenLobby.classList.remove('hidden');
    hidePops();
  }

  /* ══════════════════════════════════════════════════════════════════════
     모달 시스템
     ══════════════════════════════════════════════════════════════════════ */
  var MODAL_WIDTH = { avatar: 'wide', ticket: '', drink: '', gift: 'narrow', photo: 'wide', guestbook: '', admin: 'xwide', online: '' };

  function openModal(kind) {
    hidePops();
    modalState.open = kind;
    dom.modalRoot.classList.remove('hidden');
    dom.modalRoot.setAttribute('aria-hidden', 'false');
    dom.modalPanel.className = 'modal-panel' + (MODAL_WIDTH[kind] ? ' ' + MODAL_WIDTH[kind] : '');
    ctxPillKey = '__force__';
    updateCtxPill();
    renderModal();
  }
  function renderModal() {
    var k = modalState.open;
    if (!k) return;
    if (k === 'avatar') renderAvatarModal();
    else if (k === 'ticket') renderTicketModal();
    else if (k === 'drink') renderDrinkModal();
    else if (k === 'gift') renderGiftModal();
    else if (k === 'photo') renderPhotoModal();
    else if (k === 'guestbook') renderGuestbookModal();
    else if (k === 'admin') renderAdminModal();
    else if (k === 'online') renderOnlineModal();
  }
  function closeModal() {
    var k = modalState.open;
    modalState.open = null;
    dom.modalRoot.classList.add('hidden');
    dom.modalRoot.setAttribute('aria-hidden', 'true');
    dom.modalPanel.innerHTML = '';
    dom.modalPanel.className = 'modal-panel';
    if (k === 'admin') { modalState.editingAwardId = null; modalState.deleteConfirmId = null; modalState.resetConfirm = false; modalState.adminGiftDraft = null; }
    if (k === 'guestbook') modalState.gbSig = '';
    if (k === 'avatar') modalState.avatar = null;
    ctxPillKey = '__force__';
    updateCtxPill();
  }
  function modalHeader(titleHtml) {
    return '<div class="modal-head"><h2 class="modal-title" id="modalTitle">' + titleHtml + '</h2><button class="modal-close" type="button" id="modalCloseBtn" aria-label="' + esc(t('common.close')) + '">✕</button></div>';
  }
  function bindModalClose() {
    var b = $('modalCloseBtn');
    if (b) b.addEventListener('click', closeModal);
  }

  /* ────────────────────────────── 1) 아바타 모달 ────────────────────────────── */
  function openAvatarModal(mode) {
    modalState.avatar = { mode: mode || 'enter', avatar: profile.avatar || 'nekonin001', nick: profile.nickname || '' };
    openModal('avatar');
  }
  function renderAvatarModal() {
    var d = modalState.avatar;
    if (!d) { d = modalState.avatar = { mode: 'enter', avatar: profile.avatar || 'nekonin001', nick: profile.nickname || '' }; }
    var sp = SPRITE_MAP[d.avatar] || SPRITES[0];
    var html = modalHeader(esc(d.mode === 'enter' ? t('avatar.title') : t('avatar.titleChange')));
    html += '<div class="modal-body">';
    html += '<p class="modal-sub">' + esc(t('avatar.sub')) + '</p>';
    html += '<div class="avatar-layout">';
    html += '<div class="avatar-preview-box"><canvas id="avatarPreview" width="312" height="332" aria-label="' + esc(t('avatar.preview')) + '"></canvas><span class="avatar-preview-name" id="avatarPreviewName">' + esc(sp.name) + '</span></div>';
    html += '<div>';
    html += '<div class="field"><label for="avatarNick">' + esc(t('avatar.nickLabel')) + '</label><div class="avatar-nick-row"><input id="avatarNick" class="input" type="text" maxlength="12" autocomplete="off" placeholder="' + esc(t('avatar.nickPh')) + '" value="' + esc(d.nick) + '"><button type="button" class="btn sm" id="avatarRandom">' + esc(t('avatar.random')) + '</button></div></div>';
    html += '<div class="avatar-grid" id="avatarGrid" role="listbox" aria-label="' + esc(t('avatar.title')) + '">';
    SPRITES.forEach(function (s) {
      html += '<button type="button" class="avatar-cell' + (s.id === d.avatar ? ' active' : '') + '" data-avatar-id="' + s.id + '" role="option" aria-label="' + esc(s.name) + '" aria-selected="' + (s.id === d.avatar) + '" style="background-image:url(\'' + s.src + '\')"></button>';
    });
    html += '</div></div></div></div>';
    html += '<div class="modal-foot"><button type="button" class="btn primary block" id="avatarConfirm">' + esc(t('avatar.confirm')) + '</button></div>';
    dom.modalPanel.innerHTML = html;
    bindModalClose();
    drawAvatarPreview();
    var grid = $('avatarGrid');
    grid.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-avatar-id]');
      if (!btn) return;
      d.avatar = btn.getAttribute('data-avatar-id');
      grid.querySelectorAll('.avatar-cell').forEach(function (c) {
        var on = c.getAttribute('data-avatar-id') === d.avatar;
        c.classList.toggle('active', on); c.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      var info = SPRITE_MAP[d.avatar];
      if ($('avatarPreviewName')) $('avatarPreviewName').textContent = info ? info.name : '';
      drawAvatarPreview();
    });
    var nick = $('avatarNick');
    nick.addEventListener('input', function () { d.nick = nick.value; });
    $('avatarRandom').addEventListener('click', function () {
      var pick = SPRITES[Math.floor(Math.random() * SPRITES.length)];
      if (pick.id === d.avatar) pick = SPRITES[(SPRITES.indexOf(pick) + 7) % SPRITES.length];
      d.avatar = pick.id;
      grid.querySelectorAll('.avatar-cell').forEach(function (c) {
        var on = c.getAttribute('data-avatar-id') === d.avatar;
        c.classList.toggle('active', on); c.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      if ($('avatarPreviewName')) $('avatarPreviewName').textContent = pick.name;
      drawAvatarPreview();
    });
    $('avatarConfirm').addEventListener('click', function () {
      var name = (nick.value || '').trim().slice(0, 12);
      if (!name) { showToast(t('avatar.nickRequired')); try { nick.focus(); } catch (e) {} return; }
      var changed = (name !== profile.nickname || d.avatar !== profile.avatar);
      profile.avatar = d.avatar;
      profile.nickname = name;
      persistProfile();
      if (window.AwardsOnline && window.AwardsOnline.refreshMe) window.AwardsOnline.refreshMe();
      var mode = d.mode;
      closeModal();
      if (mode === 'enter') {
        enterMap();
        showToast(t('toast.welcome'), 3000);
      } else {
        showToast(t('toast.profileSaved'));
      }
    });
  }
  function drawAvatarPreview() {
    var cv = $('avatarPreview');
    if (!cv || !modalState.avatar) return;
    var c = cv.getContext('2d', { willReadFrequently: true });
    var w = cv.width, h = cv.height, p = pal;
    var d = modalState.avatar;
    c.imageSmoothingEnabled = false;
    /* 배경 */
    var bg = c.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#120c28'); bg.addColorStop(1, '#241848');
    c.fillStyle = bg; c.fillRect(0, 0, w, h);
    /* 미니 아치 */
    c.strokeStyle = p.gold; c.lineWidth = 4;
    c.beginPath();
    c.moveTo(18, h - 40); c.lineTo(18, 110);
    c.quadraticCurveTo(18, 26, w / 2, 26);
    c.quadraticCurveTo(w - 18, 26, w - 18, 110);
    c.lineTo(w - 18, h - 40);
    c.stroke();
    /* 커튼 */
    drawCurtain(c, 22, 30, 46, h - 70, 'L', 0);
    drawCurtain(c, w - 68, 30, 46, h - 70, 'R', 0);
    /* 스포트라이트 */
    var rg = c.createRadialGradient(w / 2, h * 0.62, 4, w / 2, h * 0.62, 120);
    rg.addColorStop(0, 'rgba(' + p.beam + ',0.4)'); rg.addColorStop(1, 'rgba(' + p.beam + ',0)');
    c.fillStyle = rg; c.fillRect(0, 0, w, h);
    /* 받침대 */
    ellipse(c, w / 2, h - 54, 74, 15, 'rgba(0,0,0,0.45)');
    ellipse(c, w / 2, h - 58, 70, 13, p.goldD);
    ellipse(c, w / 2, h - 62, 66, 11, p.gold);
    ellipse(c, w / 2, h - 64, 58, 8, p.goldL);
    /* 스프라이트 (down 정지 프레임, 7배) */
    ellipse(c, w / 2, h - 64, 42, 9, 'rgba(0,0,0,0.28)');
    c.save();
    c.translate(w / 2, h - 64);
    c.rotate(Math.sin(Date.now() / 700) * 0.015);
    drawSpriteFrame(c, spriteImgs[d.avatar] || spriteImgs.nekonin001, 0, 0, 'down', 1, 7);
    c.restore();
    if (Date.now() % 2200 < 400) requestAnimationFrame(function () { if (modalState.open === 'avatar') drawAvatarPreview(); });
  }

  /* ────────────────────────────── 2) 티켓 모달 ────────────────────────────── */
  function openTicketModal() { openModal('ticket'); }
  function renderTicketModal() {
    var html = modalHeader(esc(t('ticket.title')));
    html += '<div class="modal-body"><p class="modal-sub">' + esc(t('ticket.sub') || '') + '</p>';
    html += '<canvas id="ticketCanvas" class="canvas-preview" width="720" height="400"></canvas></div>';
    html += '<div class="modal-foot"><button type="button" class="btn ghost" id="ticketAvatarBtn">' + esc(t('ticket.changeAvatar')) + '</button><button type="button" class="btn primary" id="ticketDownloadBtn">' + esc(t('ticket.download')) + '</button></div>';
    dom.modalPanel.innerHTML = html;
    bindModalClose();
    drawTicketCanvas();
    $('ticketDownloadBtn').addEventListener('click', function () {
      var cv = $('ticketCanvas');
      if (!cv) return;
      var name = safeFileName(profile.nickname || 'guest');
      downloadDataUrl(cv.toDataURL('image/png'), 'awards-ticket-' + name + '.png');
      showToast(t('toast.ticketSaved'));
    });
    $('ticketAvatarBtn').addEventListener('click', function () { openAvatarModal('edit'); });
  }
  function safeFileName(s) { return String(s || 'awards').replace(/[^\w가-힣.-]+/g, '_').slice(0, 30) || 'awards'; }
  function downloadDataUrl(dataUrl, filename) {
    try {
      var a = document.createElement('a');
      a.href = dataUrl; a.download = filename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { try { a.remove(); } catch (e) {} }, 100);
      return true;
    } catch (e) { return false; }
  }
  function drawTicketCanvas() {
    var cv = $('ticketCanvas');
    if (!cv) return;
    var c = cv.getContext('2d', { willReadFrequently: true });
    var w = cv.width, h = cv.height, p = pal;
    var seatTxt = profile.ticketSeat ? profile.ticketSeat : t('ticket.freeSeat');
    var nick = profile.nickname || t('ticket.guest');
    function paint() {
      c.clearRect(0, 0, w, h);
      c.imageSmoothingEnabled = false;
      /* 티켓 베이스 */
      fillRR(c, 6, 6, w - 12, h - 12, 26, '#120d2a');
      strokeRR(c, 6, 6, w - 12, h - 12, 26, p.gold, 6);
      strokeRR(c, 16, 16, w - 32, h - 32, 18, p.goldD, 1.5);
      /* 배경 장식 */
      c.save(); rr(c, 18, 18, w - 36, h - 36, 16); c.clip();
      var bgG = c.createLinearGradient(0, 0, w, h);
      bgG.addColorStop(0, '#1c1240'); bgG.addColorStop(0.55, '#2a1a55'); bgG.addColorStop(1, '#140d2e');
      c.fillStyle = bgG; c.fillRect(18, 18, w - 36, h - 36);
      c.globalAlpha = 0.25;
      for (var i = 0; i < 5; i++) {
        c.fillStyle = p.goldL; starPath(c, 70 + i * 118, 340 - (i % 2) * 22, 4, 7, 3); c.fill();
      }
      c.globalAlpha = 1;
      /* 스포트라이트 */
      var rg = c.createRadialGradient(620, 140, 10, 620, 140, 220);
      rg.addColorStop(0, 'rgba(' + p.beam + ',0.3)'); rg.addColorStop(1, 'rgba(' + p.beam + ',0)');
      c.fillStyle = rg; c.fillRect(450, 0, w - 450, h);
      c.restore();
      /* 절취선 + 노치 */
      c.fillStyle = p.gold; c.globalAlpha = 0.85;
      for (var dy = 30; dy < h - 24; dy += 14) c.fillRect(528, dy, 2.5, 8);
      c.globalAlpha = 1;
      ellipse(c, 528, 6, 14, 12, '#00000000');
      c.save(); c.globalCompositeOperation = 'destination-out';
      c.beginPath(); c.arc(528, 8, 14, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(528, h - 8, 14, 0, Math.PI * 2); c.fill();
      c.restore();
      /* 왼쪽 본권 텍스트 */
      c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      c.fillStyle = p.gold;
      c.font = fontPx(17, 700);
      c.fillText('VIP INVITATION', 40, 56);
      c.fillStyle = p.goldL;
      c.font = fontSmall(13);
      c.fillText('★ ' + t('ticket.admit') + ' ★', 40, 80);
      /* 행사명 */
      var fs = fitSize(c, meta.title || '', 450, 700, 38, 20);
      c.font = fontPx(fs, 700); c.fillStyle = '#fff8e8';
      c.fillText(ellipsize(c, meta.title || '', 450), 40, 136);
      /* 부제 */
      c.font = fontSmall(16); c.fillStyle = 'rgba(245,240,255,0.82)';
      c.fillText(ellipsize(c, meta.subtitle || '', 450), 40, 164);
      c.fillStyle = p.gold; c.globalAlpha = 0.7; c.fillRect(40, 184, 450, 1.5); c.globalAlpha = 1;
      /* GUEST / DATE / SEAT */
      function labelRow(label, value, x, y, vSize) {
        c.textAlign = 'left';
        c.font = fontSmall(12); c.fillStyle = p.gold;
        c.fillText(label, x, y);
        c.font = fontPx(vSize || 22, 700); c.fillStyle = '#fff8e8';
        c.fillText(ellipsize(c, value, 190), x, y + 28);
      }
      labelRow('GUEST', nick, 40, 222, 24);
      labelRow(t('ticket.dateLabel'), meta.date || '—', 264, 222, 20);
      labelRow(t('ticket.seatWord'), seatTxt, 40, 292, 24);
      labelRow(t('ticket.noWord'), 'No. ' + (Math.abs(hashCode(nick + meta.date)) % 9000 + 1000) + '-' + (profile.avatar || '').replace('nekonin', ''), 264, 292, 18);
      /* 오른쪽 스텁: 아바타 + 바코드 */
      c.textAlign = 'center';
      c.font = fontSmall(12); c.fillStyle = p.gold;
      c.fillText('ADMIT ONE', 620, 46);
      /* 원형 프레임 */
      c.fillStyle = 'rgba(242,201,94,0.12)'; c.beginPath(); c.arc(620, 148, 82, 0, Math.PI * 2); c.fill();
      c.strokeStyle = p.gold; c.lineWidth = 4; c.beginPath(); c.arc(620, 148, 82, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = p.goldL; c.lineWidth = 1.5; c.beginPath(); c.arc(620, 148, 72, 0, Math.PI * 2); c.stroke();
      ellipse(c, 620, 226, 44, 8, 'rgba(0,0,0,0.3)');
      drawSpriteFrame(c, spriteImgs[profile.avatar] || spriteImgs.nekonin001, 620, 228, 'down', 1, 5.2);
      /* 좌석 강조 */
      fillRR(c, 560, 246, 120, 30, 10, 'rgba(242,201,94,0.18)');
      strokeRR(c, 560, 246, 120, 30, 10, p.gold, 1.5);
      c.font = fontPx(18, 700); c.fillStyle = p.goldL;
      c.fillText(seatTxt, 620, 268);
      /* 바코드 */
      var seed = Math.abs(hashCode(nick + seatTxt + meta.title));
      var bx = 552;
      c.fillStyle = '#fff4d8';
      for (var bi = 0; bi < 46 && bx < 688; bi++) {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        var bw = 1 + (seed % 3);
        if (bi % 2 === 0) c.fillRect(bx, 304, bw, 40);
        bx += bw + 1;
      }
      c.font = fontSmall(10); c.fillStyle = 'rgba(245,240,255,0.65)';
      c.fillText('ONLINE AWARDS · 2026', 620, 368);
    }
    paint();
    spriteReady(profile.avatar).then(function () { if (modalState.open === 'ticket') paint(); });
  }
  function hashCode(s) { var h = 0; s = String(s || ''); for (var i = 0; i < s.length; i++) { h = ((h << 5) - h + s.charCodeAt(i)) | 0; } return h; }

  /* ────────────────────────────── 3) 드링크 모달 ────────────────────────────── */
  function openDrinkModal() { openModal('drink'); }
  function renderDrinkModal() {
    var html = modalHeader('🍹 ' + esc(t('drink.title')));
    html += '<div class="modal-body"><p class="modal-sub">' + esc(t('drink.sub')) + '</p><div class="drink-grid">';
    DRINKS.forEach(function (d) {
      var cur = drink && drink.id === d.id;
      html += '<div class="drink-card' + (cur ? ' current' : '') + '" data-drink-card="' + d.id + '">';
      html += '<canvas width="104" height="128" data-drink-icon="' + d.id + '"></canvas>';
      html += '<span class="drink-card-name">' + esc(t('drink.' + d.id)) + '</span>';
      html += '<span class="drink-card-desc">' + esc(t('drink.' + d.id + '.d')) + '</span>';
      if (cur) html += '<span class="online-chip ok">' + esc(t('drink.current')) + ' · ' + (drink.pct) + '%</span>';
      html += '<button type="button" class="btn primary sm" data-drink-id="' + d.id + '">' + esc(t('drink.order')) + '</button>';
      html += '</div>';
    });
    html += '</div></div>';
    dom.modalPanel.innerHTML = html;
    bindModalClose();
    DRINKS.forEach(function (d) {
      var cv = dom.modalPanel.querySelector('[data-drink-icon="' + d.id + '"]');
      if (cv) drawDrinkCup(cv.getContext('2d', { willReadFrequently: true }), d.id, 52, 118, 46, 100, (drink && drink.id === d.id) ? drink.pct : 100);
    });
    dom.modalPanel.querySelectorAll('[data-drink-id]').forEach(function (b) {
      b.addEventListener('click', function () {
        orderDrink(b.getAttribute('data-drink-id'));
        closeModal();
      });
    });
  }

  /* ────────────────────────────── 4) 웰컴 기프트 모달 ────────────────────────────── */
  function openGiftModal() { openModal('gift'); }
  function renderGiftModal() {
    var g = meta.gift || {};
    var html = modalHeader('🎁 ' + esc(t('gift.title')));
    html += '<div class="modal-body"><p class="modal-sub">' + esc(t('gift.sub')) + '</p><div class="gift-wrap">';
    if (!giftClaimed) {
      html += '<div class="gift-bag-box"><canvas id="giftBagCanvas" width="300" height="300" aria-hidden="true"></canvas></div>';
      html += '<button type="button" class="btn primary block" id="giftOpenBtn">' + esc(t('gift.open')) + '</button>';
    } else {
      html += '<div class="gift-open-anim">';
      html += '<span class="gift-claimed-pill">' + esc(t('gift.claimedTag')) + '</span>';
      html += '<div class="gift-received">' + esc(t('gift.received')) + '</div>';
      html += '<div class="gift-card-box"><div class="gift-row">';
      html += '<div class="gift-badge"><span class="star">★</span><b>VIP</b><span>' + esc(t('gift.badgeSub')) + '</span><span>2026</span></div>';
      html += '<div class="gift-texts"><p class="gift-thanks-label">' + esc(t('gift.card')) + '</p><p class="gift-thanks-title">' + esc(g.title || '') + '</p><p class="gift-thanks-msg">' + esc(g.message || '') + '</p></div>';
      html += '</div>';
      html += '<div class="gift-image-zone">';
      if (g.image) {
        html += '<img id="giftImage" alt="' + esc(t('admin.gift.imageAlt')) + '" src="' + g.image + '">';
        if (g.allowGiftDownload) {
          html += '<div style="text-align:center;margin-top:10px"><button type="button" class="btn sm primary" id="giftSaveBtn">' + esc(t('gift.saveOriginal')) + '</button></div>';
        } else {
          html += '<p class="gift-save-note">🔒 ' + esc(t('gift.saveBlocked')) + '</p>';
        }
      } else {
        html += '<div class="gift-empty">' + esc(t('gift.imageEmpty')) + '</div>';
      }
      html += '</div></div></div>';
    }
    html += '</div></div>';
    html += '<div class="modal-foot"><button type="button" class="btn ghost" id="giftFootClose">' + esc(t('common.close')) + '</button></div>';
    dom.modalPanel.innerHTML = html;
    bindModalClose();
    var fc = $('giftFootClose'); if (fc) fc.addEventListener('click', closeModal);
    var openBtn = $('giftOpenBtn');
    if (openBtn) {
      drawGiftBagCanvas();
      openBtn.addEventListener('click', function () {
        giftClaimed = true;
        lsSet(LS.claimed, true);
        renderGiftModal();
      });
    }
    var saveBtn = $('giftSaveBtn');
    if (saveBtn) {
      saveBtn.addEventListener('click', function () {
        var gg = meta.gift || {};
        if (!gg.image || !gg.allowGiftDownload) return;
        var ext = /^data:image\/png/.test(gg.image) ? 'png' : 'jpg';
        downloadDataUrl(gg.image, 'awards-welcome-gift.' + ext);
        showToast(t('gift.saved'));
      });
    }
  }
  function drawGiftBagCanvas() {
    var cv = $('giftBagCanvas');
    if (!cv) return;
    var c = cv.getContext('2d', { willReadFrequently: true });
    var p = pal, w = cv.width, h = cv.height;
    c.clearRect(0, 0, w, h);
    /* 반짝이 배경 */
    var rg = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, 150);
    rg.addColorStop(0, 'rgba(' + p.beam + ',0.28)'); rg.addColorStop(1, 'rgba(' + p.beam + ',0)');
    c.fillStyle = rg; c.fillRect(0, 0, w, h);
    /* 선물 가방 */
    var bx = 82, by = 92, bw = 136, bh = 138;
    ellipse(c, w / 2, by + bh + 4, 76, 12, 'rgba(0,0,0,0.35)');
    /* 손잡이 */
    c.strokeStyle = p.goldD; c.lineWidth = 8;
    c.beginPath(); c.arc(w / 2, by, 34, Math.PI, 0); c.stroke();
    var gg = c.createLinearGradient(0, by, 0, by + bh);
    gg.addColorStop(0, p.goldL); gg.addColorStop(1, p.gold);
    fillRR(c, bx, by, bw, bh, 12, p.gold);
    c.save(); rr(c, bx, by, bw, bh, 12); c.fillStyle = gg; c.fill(); c.restore();
    strokeRR(c, bx, by, bw, bh, 12, p.goldL, 3);
    /* 리본 */
    c.fillStyle = p.carpet; c.fillRect(w / 2 - 12, by, 24, bh);
    c.fillRect(bx, by + 44, bw, 18);
    c.fillStyle = p.goldL; c.fillRect(w / 2 - 3, by, 6, bh);
    /* 리본 나비 */
    c.fillStyle = p.goldL;
    c.beginPath(); c.ellipse(w / 2 - 24, by - 6, 24, 15, -0.35, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(w / 2 + 24, by - 6, 24, 15, 0.35, 0, Math.PI * 2); c.fill();
    c.fillStyle = p.gold; c.beginPath(); c.arc(w / 2, by + 2, 12, 0, Math.PI * 2); c.fill();
    /* 별 반짝이 */
    [[54, 60], [246, 84], [66, 170], [236, 190], [140, 44]].forEach(function (pt, i) {
      c.fillStyle = i % 2 ? '#fff8e6' : p.goldL;
      starPath(c, pt[0], pt[1], 4, 9 + (i % 3) * 3, 3.5); c.fill();
    });
    /* 태그 */
    fillRR(c, w / 2 - 34, by + bh - 46, 68, 28, 8, 'rgba(18,11,36,0.82)');
    strokeRR(c, w / 2 - 34, by + bh - 46, 68, 28, 8, p.goldL, 1.5);
    c.font = fontPx(14, 700); c.fillStyle = p.goldL; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('GIFT', w / 2, by + bh - 32);
  }

  /* ────────────────────────────── 5) 포토월 모달 ────────────────────────────── */
  function openPhotoModal() {
    modalState.photo = { bg: 'gold', frame: 'star' };
    openModal('photo');
  }
  function renderPhotoModal() {
    var st = modalState.photo;
    var html = modalHeader('📸 ' + esc(t('photo.title')));
    html += '<div class="modal-body"><p class="modal-sub">' + esc(t('photo.sub')) + '</p><div class="photo-layout">';
    html += '<canvas id="photoCanvas" class="canvas-preview" width="600" height="750"></canvas>';
    html += '<div class="photo-controls">';
    html += '<span class="chip-label">' + esc(t('photo.bg')) + '</span><div class="chip-row" id="photoBgRow">';
    ['gold', 'velvet', 'midnight'].forEach(function (b) {
      html += '<button type="button" class="chip' + (st.bg === b ? ' active' : '') + '" data-photo-bg="' + b + '">' + esc(t('photo.bg.' + b)) + '</button>';
    });
    html += '</div>';
    html += '<span class="chip-label">' + esc(t('photo.frame')) + '</span><div class="chip-row" id="photoFrameRow">';
    ['star', 'ribbon', 'simple'].forEach(function (f) {
      html += '<button type="button" class="chip' + (st.frame === f ? ' active' : '') + '" data-photo-frame="' + f + '">' + esc(t('photo.frame.' + f)) + '</button>';
    });
    html += '</div>';
    html += '<button type="button" class="btn primary block" id="photoDownloadBtn">' + esc(t('photo.download')) + '</button>';
    html += '</div></div></div>';
    dom.modalPanel.innerHTML = html;
    bindModalClose();
    drawPhotoCanvas();
    dom.modalPanel.querySelectorAll('[data-photo-bg]').forEach(function (b) {
      b.addEventListener('click', function () {
        st.bg = b.getAttribute('data-photo-bg');
        dom.modalPanel.querySelectorAll('[data-photo-bg]').forEach(function (x) { x.classList.toggle('active', x === b); });
        drawPhotoCanvas();
      });
    });
    dom.modalPanel.querySelectorAll('[data-photo-frame]').forEach(function (b) {
      b.addEventListener('click', function () {
        st.frame = b.getAttribute('data-photo-frame');
        dom.modalPanel.querySelectorAll('[data-photo-frame]').forEach(function (x) { x.classList.toggle('active', x === b); });
        drawPhotoCanvas();
      });
    });
    $('photoDownloadBtn').addEventListener('click', function () {
      var cv = $('photoCanvas');
      if (!cv) return;
      downloadDataUrl(cv.toDataURL('image/png'), 'awards-photowall-' + fmtDateCompact() + '.png');
      showToast(t('photo.saved'));
    });
  }
  function fmtDateCompact() {
    try {
      var d = new Date();
      return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    } catch (e) { return '20261229'; }
  }
  function drawPhotoCanvas() {
    var cv = $('photoCanvas');
    if (!cv || !modalState.photo) return;
    var c = cv.getContext('2d', { willReadFrequently: true });
    var w = cv.width, h = cv.height;
    var st = modalState.photo;
    var p = pal;
    var title = meta.title || 'AWARDS NIGHT';
    var nick = profile.nickname || t('ticket.guest');
    function paint() {
      c.clearRect(0, 0, w, h);
      c.imageSmoothingEnabled = false;
      /* ─ 배경 ─ */
      if (st.bg === 'gold') {
        var g = c.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#241448'); g.addColorStop(0.5, '#4a2a6a'); g.addColorStop(1, '#1a0e36');
        c.fillStyle = g; c.fillRect(0, 0, w, h);
        c.globalAlpha = 0.26; c.font = fontSmall(18); c.fillStyle = '#ffe9a8'; c.textAlign = 'center'; c.textBaseline = 'middle';
        for (var gy = -60; gy < h + 80; gy += 64) {
          for (var gx = -60; gx < w + 80; gx += 190) {
            c.save(); c.translate(gx, gy); c.rotate(-0.32);
            c.fillText('★ ' + title + ' ★', 0, 0); c.restore();
          }
        }
        c.globalAlpha = 1;
      } else if (st.bg === 'velvet') {
        c.fillStyle = '#3d0d1c'; c.fillRect(0, 0, w, h);
        drawCurtain(c, 0, 0, 130, h, 'L', 0);
        drawCurtain(c, w - 130, 0, 130, h, 'R', 0);
        c.fillStyle = '#a81e3e'; c.fillRect(0, 0, w, 54);
        c.fillStyle = '#6a1129';
        for (var vx = 0; vx < w; vx += 48) { c.beginPath(); c.arc(vx + 24, 54, 24, 0, Math.PI); c.fill(); }
        c.fillStyle = '#f3c95f'; c.fillRect(0, 74, w, 4);
        c.globalAlpha = 0.24; c.font = fontSmall(18); c.fillStyle = '#ffe9a8'; c.textAlign = 'center'; c.textBaseline = 'middle';
        for (var gy2 = -20; gy2 < h; gy2 += 76) {
          for (var gx2 = -20; gx2 < w; gx2 += 200) {
            c.save(); c.translate(gx2, gy2); c.rotate(-0.3); c.fillText('★ AWARDS ★', 0, 0); c.restore();
          }
        }
        c.globalAlpha = 1;
      } else {
        var g3 = c.createLinearGradient(0, 0, 0, h);
        g3.addColorStop(0, '#071a36'); g3.addColorStop(0.6, '#123863'); g3.addColorStop(1, '#07152b');
        c.fillStyle = g3; c.fillRect(0, 0, w, h);
        for (var i = 0; i < 60; i++) {
          var sx = ((i * 7919) % 1000) / 1000 * w, sy = ((i * 104729) % 1000) / 1000 * h * 0.8;
          c.fillStyle = 'rgba(255,240,200,' + (0.3 + (i % 4) * 0.14) + ')';
          c.fillRect(sx, sy, i % 6 === 0 ? 3 : 2, i % 6 === 0 ? 3 : 2);
        }
        var moon = c.createRadialGradient(w * 0.82, 100, 6, w * 0.82, 100, 110);
        moon.addColorStop(0, 'rgba(255,237,181,0.5)'); moon.addColorStop(1, 'rgba(255,237,181,0)');
        c.fillStyle = moon; c.fillRect(0, 0, w, 260);
        c.globalAlpha = 0.22; c.font = fontSmall(18); c.fillStyle = '#ffedb5'; c.textAlign = 'center'; c.textBaseline = 'middle';
        for (var gy3 = 40; gy3 < h; gy3 += 80) {
          for (var gx3 = -30; gx3 < w; gx3 += 210) {
            c.save(); c.translate(gx3, gy3); c.rotate(-0.28); c.fillText('★ ' + title + ' ★', 0, 0); c.restore();
          }
        }
        c.globalAlpha = 1;
      }
      /* ─ 바닥 & 카펫 ─ */
      c.fillStyle = 'rgba(6,4,14,0.72)'; c.fillRect(0, 600, w, 150);
      c.fillStyle = p.carpet; c.beginPath(); c.moveTo(190, 600); c.lineTo(410, 600); c.lineTo(500, 750); c.lineTo(100, 750); c.closePath(); c.fill();
      c.strokeStyle = p.carpetTrim; c.lineWidth = 5; c.stroke();
      /* 스포트라이트 (아바타 뒤) */
      var sp = c.createRadialGradient(300, 420, 10, 300, 440, 300);
      sp.addColorStop(0, 'rgba(255,238,180,0.5)'); sp.addColorStop(0.55, 'rgba(255,238,180,0.14)'); sp.addColorStop(1, 'rgba(255,238,180,0)');
      c.fillStyle = sp; c.fillRect(0, 60, w, 560);
      /* ─ 아바타 ─ */
      ellipse(c, 300, 610, 150, 26, 'rgba(0,0,0,0.42)');
      ellipse(c, 300, 604, 136, 22, p.goldD);
      ellipse(c, 300, 598, 126, 18, p.gold);
      c.save();
      c.beginPath(); c.rect(0, 0, w, 604); c.clip();
      drawSpriteFrame(c, spriteImgs[profile.avatar] || spriteImgs.nekonin001, 300, 604, 'down', 1, 9.5);
      c.restore();
      /* ─ 이름 플레이트 ─ */
      fillRR(c, 120, 630, 360, 52, 14, 'rgba(14,9,28,0.88)');
      strokeRR(c, 120, 630, 360, 52, 14, p.gold, 2.5);
      var fsN = fitSize(c, nick, 330, 700, 28, 14);
      c.font = fontPx(fsN, 700); c.fillStyle = '#fff8e8'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(ellipsize(c, nick, 330), 300, 657);
      c.font = fontSmall(15); c.fillStyle = p.goldL;
      c.fillText(ellipsize(c, '★ ' + title + ' · ' + (meta.date || ''), 360), 300, 704);
      /* 상단 타이틀 */
      c.font = fontSmall(16); c.fillStyle = 'rgba(255,246,225,0.92)'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('AWARDS NIGHT · 2026', 300, 92);
      /* ─ 프레임 ─ */
      if (st.frame === 'star') {
        c.strokeStyle = p.gold; c.lineWidth = 12; c.strokeRect(18, 18, w - 36, h - 36);
        c.strokeStyle = p.goldL; c.lineWidth = 3; c.strokeRect(32, 32, w - 64, h - 64);
        [[48, 48], [w - 48, 48], [48, h - 48], [w - 48, h - 48]].forEach(function (pt) {
          c.fillStyle = p.goldL; starPath(c, pt[0], pt[1], 5, 20, 8.5); c.fill();
          c.fillStyle = '#fff8e8'; starPath(c, pt[0], pt[1], 5, 9, 4); c.fill();
        });
        c.fillStyle = p.gold; c.fillRect(220, 20, 160, 10);
      } else if (st.frame === 'ribbon') {
        c.strokeStyle = p.gold; c.lineWidth = 5; c.strokeRect(18, 18, w - 36, h - 36);
        c.strokeStyle = p.goldD; c.lineWidth = 2; c.strokeRect(30, 30, w - 60, h - 60);
        /* 코너 리본 */
        c.save(); c.translate(0, 0);
        c.fillStyle = p.carpet; c.beginPath(); c.moveTo(0, 0); c.lineTo(190, 0); c.lineTo(0, 190); c.closePath(); c.fill();
        c.strokeStyle = p.gold; c.lineWidth = 4; c.stroke();
        c.fillStyle = p.goldL; c.font = fontPx(22, 700); c.textAlign = 'center'; c.textBaseline = 'middle';
        c.save(); c.translate(62, 62); c.rotate(-Math.PI / 4); c.fillText('VIP', 0, 0); c.restore();
        c.restore();
      } else {
        c.strokeStyle = p.gold; c.lineWidth = 8; c.strokeRect(20, 20, w - 40, h - 40);
        c.strokeStyle = p.goldD; c.lineWidth = 2; c.strokeRect(32, 32, w - 64, h - 64);
      }
    }
    paint();
    spriteReady(profile.avatar).then(function () { if (modalState.open === 'photo') paint(); });
  }

  /* ────────────────────────────── 6) 방명록 모달 ────────────────────────────── */
  function openGuestbookModal() { modalState.gbSig = ''; openModal('guestbook'); }
  function renderGuestbookModal() {
    var html = modalHeader('✍️ ' + esc(t('gb.title')));
    html += '<div class="modal-body"><p class="modal-sub">' + esc(t('gb.sub')) + '</p>';
    html += '<div id="gbCount" class="modal-sub" style="margin-bottom:6px"></div>';
    html += '<div id="gbList" class="gb-list" aria-live="off"></div>';
    html += '<form id="gbForm" class="gb-form" autocomplete="off"><input id="gbInput" class="input" type="text" maxlength="120" placeholder="' + esc(t('gb.ph')) + '" aria-label="' + esc(t('gb.ph')) + '"><button type="submit" class="btn primary" id="gbSendBtn">' + esc(t('gb.submit')) + '</button></form>';
    html += '</div>';
    dom.modalPanel.innerHTML = html;
    bindModalClose();
    modalState.gbSig = '';
    syncGuestbookList();
    var form = $('gbForm');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var inp = $('gbInput');
      var text = (inp.value || '').trim();
      if (!text) { showToast(t('gb.needText')); return; }
      addGuestbookMessage(text, true);
      inp.value = '';
    });
  }
  /* 방명록 목록 동기화 — 변경된 때에만 DOM을 건드림 (무깜빡임) */
  function syncGuestbookList() {
    var listEl = $('gbList');
    if (!listEl) return;
    var countEl = $('gbCount');
    if (countEl) countEl.textContent = t('gb.count', { n: guestbook.length });
    var sig = JSON.stringify(guestbook.map(function (g) { return [g.id, g.name, g.avatar, g.text, g.ts]; }));
    if (sig === modalState.gbSig) return;
    modalState.gbSig = sig;
    if (!guestbook.length) {
      listEl.innerHTML = '<div class="gb-empty">' + esc(t('gb.empty')) + '</div>';
      return;
    }
    /* 기존 노드 재사용하며 순서만 맞춤 (전체 교체 X → 깜빡임 0) */
    var existing = {};
    Array.prototype.forEach.call(listEl.children, function (ch) {
      var id = ch.getAttribute('data-gb-id');
      if (id) existing[id] = ch;
    });
    /* 빈 메시지 제거 */
    Array.prototype.slice.call(listEl.children).forEach(function (ch) {
      if (!ch.getAttribute('data-gb-id')) listEl.removeChild(ch);
    });
    var prev = null;
    guestbook.forEach(function (g) {
      var node = existing[g.id];
      if (!node) {
        node = document.createElement('div');
        node.className = 'gb-item';
        node.setAttribute('data-gb-id', g.id);
        var av = document.createElement('span');
        av.className = 'gb-av';
        av.style.backgroundImage = "url('" + ((SPRITE_MAP[g.avatar] || SPRITES[0]).src) + "')";
        var main = document.createElement('div'); main.className = 'gb-main';
        var metaEl = document.createElement('div'); metaEl.className = 'gb-meta';
        var nm = document.createElement('span'); nm.className = 'gb-name'; nm.textContent = g.name;
        var tm = document.createElement('span'); tm.className = 'gb-time'; tm.textContent = fmtGbTime(g.ts);
        metaEl.appendChild(nm); metaEl.appendChild(tm);
        var tx = document.createElement('div'); tx.className = 'gb-text'; tx.textContent = g.text;
        main.appendChild(metaEl); main.appendChild(tx);
        node.appendChild(av); node.appendChild(main);
      }
      /* 위치 보정 (이미 올바른 위치면 appendChild 안 함 → 리플로우 최소화) */
      var wantNext = prev ? prev.nextSibling : listEl.firstChild;
      if (wantNext !== node) listEl.insertBefore(node, wantNext);
      prev = node;
    });
    /* 목록에 없는 이전 노드 제거 */
    var ids = {};
    guestbook.forEach(function (g) { ids[g.id] = true; });
    Array.prototype.slice.call(listEl.children).forEach(function (ch) {
      var id = ch.getAttribute('data-gb-id');
      if (id && !ids[id]) listEl.removeChild(ch);
    });
    listEl.scrollTop = listEl.scrollHeight;
  }
  function fmtGbTime(ts) {
    try {
      var d = new Date(ts || Date.now());
      return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    } catch (e) { return ''; }
  }
  function addGuestbookMessage(text, fromForm) {
    text = String(text || '').trim().slice(0, 120);
    if (!text) { if (fromForm !== false) showToast(t('gb.needText')); return false; }
    var g = {
      id: 'g-' + Date.now().toString(36) + '-' + uidShort(),
      name: (profile.nickname || t('ticket.guest')).slice(0, 16),
      avatar: profile.avatar || 'nekonin001',
      text: text,
      ts: Date.now()
    };
    guestbook.push(g);
    if (guestbook.length > 150) guestbook = guestbook.slice(-150);
    persistGuestbook();
    syncGuestbookList();
    showToast(t('gb.saved'));
    if (window.AwardsOnline && window.AwardsOnline.pushGuestbook) window.AwardsOnline.pushGuestbook(guestbook);
    return true;
  }

  /* ────────────────────────────── 7) 주최자 관리 모달 ────────────────────────────── */
  function openAdminModal() {
    modalState.adminTab = modalState.adminTab || 'event';
    modalState.editingAwardId = null; modalState.deleteConfirmId = null; modalState.resetConfirm = false;
    modalState.adminGiftDraft = null;
    openModal('admin');
  }
  function renderAdminModal() {
    var tabs = [
      { id: 'event', key: 'admin.tab.event' },
      { id: 'awards', key: 'admin.tab.awards' },
      { id: 'gift', key: 'admin.tab.gift' },
      { id: 'data', key: 'admin.tab.data' }
    ];
    var html = modalHeader('⚙️ ' + esc(t('admin.title')));
    html += '<div class="admin-tabs" role="tablist">';
    tabs.forEach(function (tb) {
      html += '<button type="button" class="admin-tab' + (modalState.adminTab === tb.id ? ' active' : '') + '" role="tab" aria-selected="' + (modalState.adminTab === tb.id) + '" data-admin-tab="' + tb.id + '">' + esc(t(tb.key)) + '</button>';
    });
    html += '</div><div class="modal-body" id="adminBody"></div>';
    dom.modalPanel.innerHTML = html;
    bindModalClose();
    dom.modalPanel.querySelectorAll('[data-admin-tab]').forEach(function (b) {
      b.addEventListener('click', function () {
        modalState.adminTab = b.getAttribute('data-admin-tab');
        modalState.editingAwardId = null; modalState.deleteConfirmId = null; modalState.resetConfirm = false;
        if (modalState.adminTab !== 'gift') modalState.adminGiftDraft = null;
        dom.modalPanel.querySelectorAll('[data-admin-tab]').forEach(function (x) {
          var on = x.getAttribute('data-admin-tab') === modalState.adminTab;
          x.classList.toggle('active', on); x.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        renderAdminBody();
      });
    });
    renderAdminBody();
  }
  function renderAdminBody() {
    var body = $('adminBody');
    if (!body) return;
    var tab = modalState.adminTab;
    if (tab === 'event') renderAdminEvent(body);
    else if (tab === 'awards') renderAdminAwards(body);
    else if (tab === 'gift') renderAdminGift(body);
    else renderAdminData(body);
  }
  function renderAdminEvent(body) {
    body.innerHTML =
      '<div class="field"><label for="evTitle">' + esc(t('admin.event.title')) + '</label><input id="evTitle" class="input" type="text" maxlength="60" value="' + esc(meta.title) + '"></div>' +
      '<div class="field"><label for="evSubtitle">' + esc(t('admin.event.subtitle')) + '</label><input id="evSubtitle" class="input" type="text" maxlength="120" value="' + esc(meta.subtitle) + '"></div>' +
      '<div class="row-2">' +
      '<div class="field"><label for="evDate">' + esc(t('admin.event.date')) + '</label><input id="evDate" class="input" type="text" maxlength="40" value="' + esc(meta.date) + '"></div>' +
      '<div class="field"><label for="evScreen">' + esc(t('admin.event.screen')) + '</label><input id="evScreen" class="input" type="text" maxlength="80" value="' + esc(meta.screenLine) + '"></div>' +
      '</div>' +
      '<p class="admin-note">' + esc(t('admin.event.note')) + '</p>' +
      '<button type="button" class="btn primary" id="evSave">' + esc(t('admin.event.apply')) + '</button>';
    $('evSave').addEventListener('click', function () {
      var title = ($('evTitle').value || '').trim();
      if (!title) { showToast(t('admin.event.required')); try { $('evTitle').focus(); } catch (e) {} return; }
      meta.title = title.slice(0, 60);
      meta.subtitle = ($('evSubtitle').value || '').trim().slice(0, 120);
      meta.date = ($('evDate').value || '').trim().slice(0, 40);
      meta.screenLine = ($('evScreen').value || '').trim().slice(0, 80);
      commitMeta({ silentAdmin: true });
      if (window.AwardsOnline && window.AwardsOnline.isOwner && !window.AwardsOnline.isOwner() && window.AwardsOnline.isConnected && window.AwardsOnline.isConnected()) {
        showToast(t('online.guestNote'));
      } else {
        showToast(t('admin.event.saved'));
      }
    });
  }
  function renderAdminAwards(body) {
    var editing = null;
    if (modalState.editingAwardId) {
      for (var i = 0; i < meta.awards.length; i++) if (meta.awards[i].id === modalState.editingAwardId) editing = meta.awards[i];
      if (!editing) modalState.editingAwardId = null;
    }
    var html = '';
    var nowName = currentAwardName();
    html += '<p class="admin-note">' + esc(t('admin.awards.now')) + ': <b style="color:var(--gold-l)">🏆 ' + esc(nowName) + '</b></p>';
    html += '<div id="awardList">';
    if (!meta.awards.length) {
      html += '<div class="award-empty">' + esc(t('admin.awards.empty')) + '</div>';
    } else {
      meta.awards.forEach(function (a, idx) {
        var cur = idx === (meta.currentAward || 0);
        var confirming = modalState.deleteConfirmId === a.id;
        html += '<div class="award-row' + (cur ? ' current' : '') + '" data-award-id="' + esc(a.id) + '">';
        html += '<div class="award-info">';
        html += '<div class="award-name">' + (cur ? '📣 ' : '') + esc(a.name || '(이름 없음)') + '</div>';
        html += '<div class="award-winner">' + esc(a.winner || '—') + '</div>';
        if (a.comment) html += '<div class="award-comment">' + esc(a.comment) + '</div>';
        html += '</div>';
        html += '<div class="award-acts">';
        html += '<button type="button" class="btn sm primary" data-award-act="announce" data-idx="' + idx + '">' + esc(t('admin.awards.announce')) + '</button>';
        html += '<button type="button" class="btn sm ghost" data-award-act="edit" data-id="' + esc(a.id) + '">' + esc(t('admin.awards.edit')) + '</button>';
        html += '<button type="button" class="btn sm danger" data-award-act="delete" data-id="' + esc(a.id) + '">' + esc(confirming ? t('admin.awards.confirmDel') : t('admin.awards.delete')) + '</button>';
        html += '</div></div>';
      });
    }
    html += '</div>';
    /* 편집/추가 폼 */
    html += '<div class="award-form">';
    html += '<p class="form-title">' + esc(t(editing ? 'admin.awards.formTitleEdit' : 'admin.awards.formTitleAdd')) + '</p>';
    html += '<div class="field"><label for="awName">' + esc(t('admin.awards.name')) + '</label><input id="awName" class="input" type="text" maxlength="60" value="' + esc(editing ? editing.name : '') + '"></div>';
    html += '<div class="field"><label for="awWinner">' + esc(t('admin.awards.winner')) + '</label><input id="awWinner" class="input" type="text" maxlength="60" value="' + esc(editing ? editing.winner : '') + '"></div>';
    html += '<div class="field"><label for="awComment">' + esc(t('admin.awards.comment')) + '</label><input id="awComment" class="input" type="text" maxlength="120" value="' + esc(editing ? editing.comment : '') + '"></div>';
    html += '<div class="form-actions"><button type="button" class="btn primary" id="awSave">' + esc(t(editing ? 'admin.awards.save' : 'admin.awards.add')) + '</button>';
    if (editing) html += '<button type="button" class="btn ghost" id="awCancelEdit">' + esc(t('admin.awards.cancel')) + '</button>';
    html += '</div></div>';
    body.innerHTML = html;
    /* 이벤트 */
    body.querySelectorAll('[data-award-act]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var act = btn.getAttribute('data-award-act');
        if (act === 'announce') {
          var idx = Number(btn.getAttribute('data-idx')) || 0;
          announceAward(idx);
          modalState.deleteConfirmId = null;
          renderAdminBody();
        } else if (act === 'edit') {
          modalState.editingAwardId = btn.getAttribute('data-id');
          modalState.deleteConfirmId = null;
          renderAdminBody();
          try { var n = $('awName'); if (n) n.focus(); } catch (e) {}
        } else if (act === 'delete') {
          var id = btn.getAttribute('data-id');
          if (modalState.deleteConfirmId !== id) {
            modalState.deleteConfirmId = id;
            renderAdminBody();
            return;
          }
          deleteAward(id);
        }
      });
    });
    $('awSave').addEventListener('click', function () {
      var name = ($('awName').value || '').trim();
      if (!name) { showToast(t('admin.awards.needName')); try { $('awName').focus(); } catch (e) {} return; }
      var winner = ($('awWinner').value || '').trim().slice(0, 60);
      var comment = ($('awComment').value || '').trim().slice(0, 120);
      if (modalState.editingAwardId) {
        var found = null, foundIdx = -1;
        for (var i = 0; i < meta.awards.length; i++) if (meta.awards[i].id === modalState.editingAwardId) { found = meta.awards[i]; foundIdx = i; }
        if (found) {
          found.name = name.slice(0, 60); found.winner = winner; found.comment = comment;
          if (foundIdx === (meta.currentAward || 0)) meta.screenLine = found.name;
          modalState.editingAwardId = null;
          commitMeta({ silentAdmin: true });
          showToast(t('admin.awards.updated'));
        }
      } else {
        var newAward = { id: 'a-' + Date.now().toString(36) + uidShort(), name: name.slice(0, 60), winner: winner, comment: comment };
        meta.awards.push(newAward);
        if (!meta.screenLine) meta.screenLine = newAward.name;
        commitMeta({ silentAdmin: true });
        showToast(t('admin.awards.added'));
      }
      modalState.deleteConfirmId = null;
      renderAdminBody();
    });
    var cancelBtn = $('awCancelEdit');
    if (cancelBtn) cancelBtn.addEventListener('click', function () { modalState.editingAwardId = null; renderAdminBody(); });
  }
  function deleteAward(id) {
    var idx = -1;
    for (var i = 0; i < meta.awards.length; i++) if (meta.awards[i].id === id) idx = i;
    if (idx < 0) return;
    meta.awards.splice(idx, 1);
    if (meta.awards.length) {
      meta.currentAward = clamp(meta.currentAward || 0, 0, meta.awards.length - 1);
      if (idx === (meta.currentAward || 0) || !meta.screenLine) meta.screenLine = meta.awards[meta.currentAward].name || '';
    } else {
      meta.currentAward = 0;
      meta.screenLine = '';
    }
    modalState.deleteConfirmId = null;
    modalState.editingAwardId = null;
    commitMeta({ silentAdmin: true });
    showToast(t('admin.awards.deleted'));
    renderAdminBody();
  }
  function renderAdminGift(body) {
    if (!modalState.adminGiftDraft) {
      modalState.adminGiftDraft = {
        image: meta.gift.image || '',
        title: meta.gift.title || '', message: meta.gift.message || '',
        allow: !!meta.gift.allowGiftDownload
      };
    }
    var d = modalState.adminGiftDraft;
    var html = '';
    html += '<div class="field"><label for="gfTitle">' + esc(t('admin.gift.title')) + '</label><input id="gfTitle" class="input" type="text" maxlength="60" value="' + esc(d.title) + '"></div>';
    html += '<div class="field"><label for="gfMessage">' + esc(t('admin.gift.message')) + '</label><textarea id="gfMessage" class="textarea" maxlength="240">' + esc(d.message) + '</textarea></div>';
    html += '<div class="field"><label>' + esc(t('admin.gift.image')) + '</label>';
    html += '<div class="gift-img-preview" id="gfPreview"></div>';
    html += '<div class="form-actions"><label class="btn sm" for="gfFile">' + esc(t('admin.gift.upload')) + '</label><input id="gfFile" class="visually-hidden" type="file" accept="image/*">';
    html += '<button type="button" class="btn sm ghost' + (d.image ? '' : ' hidden') + '" id="gfRemove">' + esc(t('admin.gift.remove')) + '</button></div></div>';
    html += '<label class="toggle-row"><span class="toggle"><input type="checkbox" id="gfAllow"' + (d.allow ? ' checked' : '') + '><i></i></span><span class="toggle-text"><b>' + esc(t('admin.gift.allow')) + '</b><small>' + esc(t('admin.gift.allowDesc')) + '</small></span></label>';
    html += '<button type="button" class="btn primary" id="gfSave">' + esc(t('admin.gift.save')) + '</button>';
    body.innerHTML = html;
    function renderPreview() {
      var box = $('gfPreview');
      if (!box) return;
      if (d.image) box.innerHTML = '<img alt="' + esc(t('admin.gift.imageAlt')) + '" src="' + d.image + '">';
      else box.innerHTML = '<div class="gift-img-none">' + esc(t('admin.gift.none')) + '</div>';
      var rm = $('gfRemove');
      if (rm) rm.classList.toggle('hidden', !d.image);
    }
    renderPreview();
    function syncInputs() {
      var ti = $('gfTitle'), me = $('gfMessage'), al = $('gfAllow');
      if (ti) d.title = ti.value;
      if (me) d.message = me.value;
      if (al) d.allow = !!al.checked;
    }
    $('gfFile').addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      if (!/^image\//.test(file.type || '')) { showToast(t('admin.gift.tooBig')); return; }
      syncInputs();
      compressImageFile(file, 900, 0.82).then(function (dataUrl) {
        if (!dataUrl) { showToast(t('admin.gift.tooBig')); return; }
        if (dataUrl.length > 950000) return compressImageFile(file, 640, 0.7);
        return dataUrl;
      }).then(function (dataUrl) {
        if (!dataUrl || dataUrl.length > 950000) { showToast(t('admin.gift.tooBig')); return; }
        d.image = dataUrl;
        renderPreview();
        showToast(t('admin.gift.imgReady'));
      }).catch(function () { showToast(t('admin.gift.tooBig')); });
    });
    $('gfRemove').addEventListener('click', function () {
      syncInputs();
      d.image = '';
      renderPreview();
      showToast(t('admin.gift.imgRemoved'));
    });
    $('gfSave').addEventListener('click', function () {
      syncInputs();
      meta.gift = {
        title: String(d.title || '').trim().slice(0, 60),
        message: String(d.message || '').trim().slice(0, 240),
        allowGiftDownload: !!d.allow,
        image: d.image || ''
      };
      commitMeta({ silentAdmin: true });
      showToast(t('admin.gift.saved'));
    });
  }
  function compressImageFile(file, maxDim, quality) {
    return new Promise(function (resolve) {
      try {
        var reader = new FileReader();
        reader.onerror = function () { resolve(null); };
        reader.onload = function () {
          var img = new Image();
          img.onerror = function () { resolve(null); };
          img.onload = function () {
            try {
              var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
              var scale = Math.min(1, maxDim / Math.max(w, h));
              var cw = Math.max(1, Math.round(w * scale)), ch = Math.max(1, Math.round(h * scale));
              var cv = document.createElement('canvas');
              cv.width = cw; cv.height = ch;
              var c = cv.getContext('2d', { willReadFrequently: true });
              c.fillStyle = '#ffffff'; c.fillRect(0, 0, cw, ch);
              c.drawImage(img, 0, 0, cw, ch);
              resolve(cv.toDataURL('image/jpeg', quality || 0.82));
            } catch (e) { resolve(null); }
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      } catch (e) { resolve(null); }
    });
  }
  function renderAdminData(body) {
    var html = '';
    html += '<div class="admin-data-block"><b>' + esc(t('admin.data.backup')) + '</b><p class="admin-note" style="margin:0">' + esc(t('admin.data.backupDesc')) + '</p><button type="button" class="btn sm primary" id="dtBackup">' + esc(t('admin.data.backup')) + '</button></div>';
    html += '<div class="admin-data-block"><b>' + esc(t('admin.data.restore')) + '</b><p class="admin-note" style="margin:0">' + esc(t('admin.data.restoreDesc')) + '</p><label class="btn sm" for="dtFile">' + esc(t('admin.data.restore')) + '</label><input id="dtFile" class="visually-hidden" type="file" accept="application/json,.json"></div>';
    html += '<div class="admin-data-block"><b>' + esc(t('admin.data.reset')) + '</b><p class="admin-note" style="margin:0">' + esc(t('admin.data.resetDesc')) + '</p><button type="button" class="btn sm danger" id="dtReset">' + esc(t('admin.data.reset')) + '</button></div>';
    body.innerHTML = html;
    $('dtBackup').addEventListener('click', exportBackup);
    $('dtFile').addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      var reader = new FileReader();
      reader.onerror = function () { showToast(t('admin.data.restoreFail')); };
      reader.onload = function () { importBackup(String(reader.result || '')); };
      reader.readAsText(file);
    });
    $('dtReset').addEventListener('click', function (e) {
      var b = e.currentTarget;
      if (!modalState.resetConfirm) {
        modalState.resetConfirm = true;
        b.textContent = t('admin.data.resetConfirm');
        return;
      }
      try {
        Object.keys(LS).forEach(function (k) { lsRemove(LS[k]); });
        idbSet('gift_image', '').catch(function () {});
      } catch (err) {}
      try { window.location.reload(); } catch (err2) {}
    });
  }
  function exportBackup() {
    var data = {
      app: 'online-awards', version: VERSION, exportedAt: new Date().toISOString(),
      meta: meta, profile: profile, guestbook: guestbook, giftClaimed: giftClaimed, theme: themeId, lang: lang
    };
    var json = JSON.stringify(data, null, 2);
    try {
      var blob = new Blob([json], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      var d = new Date();
      var stamp = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '-' + String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0');
      a.href = url; a.download = 'online-awards-backup-' + stamp + '.json';
      a.style.display = 'none';
      document.body.appendChild(a); a.click();
      setTimeout(function () { try { a.remove(); URL.revokeObjectURL(url); } catch (e) {} }, 800);
      showToast(t('admin.data.backedUp'));
    } catch (e) { showToast(t('admin.data.restoreFail')); }
  }
  function importBackup(text) {
    var data = safeParse(text, null);
    if (!data || typeof data !== 'object' || !data.meta || typeof data.meta !== 'object' || !Array.isArray(data.meta.awards)) {
      showToast(t('admin.data.invalid'));
      return;
    }
    try {
      meta = normalizeMeta(data.meta);
      if (data.profile && typeof data.profile === 'object') {
        profile = {
          avatar: SPRITE_MAP[data.profile.avatar] ? data.profile.avatar : profile.avatar,
          nickname: String(data.profile.nickname || '').slice(0, 12),
          ticketSeat: SEAT_MAP[data.profile.ticketSeat] ? data.profile.ticketSeat : ''
        };
        persistProfile();
      }
      if (Array.isArray(data.guestbook)) {
        guestbook = data.guestbook.filter(function (g) { return g && g.id && g.text; }).map(function (g) {
          return { id: String(g.id), name: String(g.name || '손님').slice(0, 16), avatar: SPRITE_MAP[g.avatar] ? g.avatar : 'nekonin001', text: String(g.text).slice(0, 120), ts: Number(g.ts) || Date.now() };
        }).slice(-150);
        persistGuestbook();
      }
      giftClaimed = data.giftClaimed === true;
      lsSet(LS.claimed, giftClaimed);
      if (THEME_IDS.indexOf(data.theme) >= 0) setTheme(data.theme);
      if (LANG_IDS.indexOf(data.lang) >= 0) setLang(data.lang);
      persistMeta();
      updateAllMetaUI();
      if (window.AwardsOnline) {
        if (window.AwardsOnline.pushMeta) window.AwardsOnline.pushMeta(meta);
        if (window.AwardsOnline.pushGuestbook) window.AwardsOnline.pushGuestbook(guestbook);
      }
      modalState.gbSig = '';
      showToast(t('admin.data.restored'));
      if (modalState.open === 'admin') { modalState.adminGiftDraft = null; renderAdminBody(); }
    } catch (e) { showToast(t('admin.data.restoreFail')); }
  }

  /* ────────────────────────────── 8) 실시간 온라인 모달 ────────────────────────────── */
  function openOnlineModal() { openModal('online'); }
  function renderOnlineModal() {
    var html = modalHeader(esc(t('online.title')));
    html += '<div class="modal-body">';
    html += '<div class="online-status-row"><span id="onlineChip" class="online-chip">—</span><span id="onlineCountChip" class="online-chip ok hidden"></span></div>';
    html += '<div id="onlineError" class="online-error hidden"></div>';
    html += '<div id="onlineNotJoined">';
    html += '<p class="modal-sub">' + esc(t('online.intro')) + '</p>';
    html += '<button type="button" class="btn primary block" id="onlineCreateBtn">' + esc(t('online.create')) + '</button>';
    html += '<p class="online-section-title">' + esc(t('online.codeLabel')) + '</p>';
    html += '<div class="online-join-row"><input id="onlineCodeInput" class="input" type="text" maxlength="9" autocomplete="off" spellcheck="false" placeholder="' + esc(t('online.codePh')) + '" aria-label="' + esc(t('online.codeLabel')) + '"><button type="button" class="btn primary" id="onlineJoinBtn">' + esc(t('online.join')) + '</button></div>';
    html += '</div>';
    html += '<div id="onlineJoined" class="hidden">';
    html += '<div class="online-code-box"><div class="online-code-wrap"><small>' + esc(t('online.roomCode')) + '</small><span class="online-code" id="onlineCodeText">----</span></div><div class="online-code-btns"><button type="button" class="btn sm" id="onlineCopyCodeBtn">' + esc(t('online.copyCode')) + '</button><button type="button" class="btn sm primary" id="onlineCopyLinkBtn">' + esc(t('online.copyLink')) + '</button></div></div>';
    html += '<p class="admin-note hidden" id="onlineGuestNote">' + esc(t('online.guestNote')) + '</p>';
    html += '<p class="online-section-title" id="onlineMembersTitle"></p>';
    html += '<ul class="online-member-list" id="onlineMembers"></ul>';
    html += '<div class="form-actions" style="margin-top:12px"><button type="button" class="btn sm danger" id="onlineLeaveBtn">' + esc(t('online.leave')) + '</button></div>';
    html += '</div></div>';
    dom.modalPanel.innerHTML = html;
    bindModalClose();
    var createBtn = $('onlineCreateBtn');
    if (createBtn) createBtn.addEventListener('click', function () { window.AwardsOnline.createRoom(); });
    var joinBtn = $('onlineJoinBtn');
    if (joinBtn) joinBtn.addEventListener('click', function () {
      var inp = $('onlineCodeInput');
      window.AwardsOnline.joinRoom(inp ? inp.value : '');
    });
    var inp2 = $('onlineCodeInput');
    if (inp2) {
      inp2.addEventListener('input', function () {
        var v = window.AwardsOnline.normalizeCode(inp2.value);
        if (v !== inp2.value) inp2.value = v;
      });
      inp2.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); window.AwardsOnline.joinRoom(inp2.value); }
      });
    }
    var copyCode = $('onlineCopyCodeBtn');
    if (copyCode) copyCode.addEventListener('click', function () {
      var st = window.AwardsOnline.getStatus();
      copyText(st.code || '', t('online.codeCopied'), t('online.copyFail'));
    });
    var copyLink = $('onlineCopyLinkBtn');
    if (copyLink) copyLink.addEventListener('click', function () {
      copyText(window.AwardsOnline.shareLink(), t('online.linkCopied'), t('online.copyFail'));
    });
    var leave = $('onlineLeaveBtn');
    if (leave) leave.addEventListener('click', function () { window.AwardsOnline.leaveRoom(false); });
    updateOnlineModalLive();
  }
  function onlineStatusLabel(st) {
    if (st.error) return st.errorQuota ? t('online.status.quota') : t('online.status.error');
    if (st.connecting) return t('online.status.connecting');
    if (st.joined) return t('online.status.joined');
    return t('online.status.local');
  }
  function updateOnlineModalLive() {
    if (modalState.open !== 'online') return;
    var st = onlineStatus;
    var chip = $('onlineChip');
    if (chip) {
      chip.textContent = onlineStatusLabel(st);
      chip.className = 'online-chip' + (st.error && !st.joined ? ' warn' : (st.joined ? ' ok' : (st.connecting ? ' warn' : '')));
    }
    var errBox = $('onlineError');
    if (errBox) {
      if (st.error) { errBox.textContent = st.error; errBox.classList.remove('hidden'); errBox.classList.toggle('quota', !!st.errorQuota); }
      else { errBox.textContent = ''; errBox.classList.add('hidden'); }
    }
    var notJoined = $('onlineNotJoined'), joined = $('onlineJoined');
    if (notJoined) notJoined.classList.toggle('hidden', !!st.joined);
    if (joined) joined.classList.toggle('hidden', !st.joined);
    var createBtn = $('onlineCreateBtn');
    if (createBtn) { createBtn.disabled = !!st.connecting; createBtn.textContent = st.connecting ? t('online.status.connecting') : t('online.create'); }
    var joinBtn = $('onlineJoinBtn');
    if (joinBtn) { joinBtn.disabled = !!st.connecting; joinBtn.textContent = st.connecting ? t('online.status.connecting') : t('online.join'); }
    var countChip = $('onlineCountChip');
    if (countChip) {
      if (st.joined) { countChip.classList.remove('hidden'); countChip.textContent = t('online.members', { n: (st.peers ? st.peers.length : 0) + 1, max: st.max || 10 }); }
      else countChip.classList.add('hidden');
    }
    if (st.joined) {
      var codeEl = $('onlineCodeText'); if (codeEl) codeEl.textContent = st.code || '----';
      var gn = $('onlineGuestNote'); if (gn) gn.classList.toggle('hidden', !!st.isOwner);
      var mt = $('onlineMembersTitle');
      if (mt) mt.textContent = t('online.members', { n: (st.peers ? st.peers.length : 0) + 1, max: st.max || 10 });
      var ul = $('onlineMembers');
      if (ul) {
        ul.innerHTML = '';
        var selfLi = document.createElement('li');
        selfLi.className = 'online-member';
        var d0 = document.createElement('span'); d0.className = 'dot';
        var n0 = document.createElement('span'); n0.className = 'nm'; n0.textContent = profile.nickname || t('ticket.guest');
        var t0 = document.createElement('span'); t0.className = 'online-tag me'; t0.textContent = t('online.you');
        selfLi.appendChild(d0); selfLi.appendChild(n0); selfLi.appendChild(t0);
        if (st.owner === st.uid && st.uid) { var th = document.createElement('span'); th.className = 'online-tag'; th.textContent = t('online.host'); selfLi.appendChild(th); }
        ul.appendChild(selfLi);
        (st.peers || []).forEach(function (p) {
          var li = document.createElement('li'); li.className = 'online-member';
          var d = document.createElement('span'); d.className = 'dot';
          var nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = p.nick || '손님';
          li.appendChild(d); li.appendChild(nm);
          if (st.owner && p.uid === st.owner) { var tg = document.createElement('span'); tg.className = 'online-tag'; tg.textContent = t('online.host'); li.appendChild(tg); }
          ul.appendChild(li);
        });
        if (!(st.peers && st.peers.length)) {
          var empty = document.createElement('li'); empty.className = 'online-empty'; empty.textContent = t('online.emptyPeers');
          ul.appendChild(empty);
        }
      }
    }
  }
  function copyText(text, okMsg, failMsg) {
    function done(ok) { showToast(ok ? okMsg : failMsg); }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { fallback(); });
        return;
      }
    } catch (e) {}
    fallback();
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
        document.body.appendChild(ta);
        ta.select(); ta.setSelectionRange(0, ta.value.length);
        var ok = document.execCommand && document.execCommand('copy');
        document.body.removeChild(ta);
        done(!!ok);
      } catch (e2) { done(false); }
    }
  }

  /* ══════════════════════════════════════════════════════════════════════
     실시간 온라인 훅
     ══════════════════════════════════════════════════════════════════════ */
  function onPeersUpdate(list) {
    var byUid = {};
    peers.forEach(function (p) { byUid[p.uid] = p; });
    var next = [];
    (list || []).forEach(function (p) {
      var old = byUid[p.uid];
      if (old) {
        old.tx = Number(p.x) || old.tx; old.ty = Number(p.y) || old.ty;
        old.nick = p.nick; old.avatar = SPRITE_MAP[p.avatar] ? p.avatar : 'nekonin001';
        old.payloadDir = p.dir; old.seat = p.seat || ''; old.drink = p.drink || null;
        old.bubble = p.bubble || ''; old.bubbleAt = p.bubbleAt || 0; old.ts = p.ts;
        if (old.seat) { var st = seatById(old.seat); if (st) { old.x = st.sx; old.y = st.sy; } }
        next.push(old);
      } else {
        next.push({
          uid: p.uid, nick: p.nick, avatar: SPRITE_MAP[p.avatar] ? p.avatar : 'nekonin001',
          x: Number(p.x) || SPAWN.x, y: Number(p.y) || SPAWN.y,
          tx: Number(p.x) || SPAWN.x, ty: Number(p.y) || SPAWN.y,
          dir: p.dir || 'down', payloadDir: p.dir || 'down',
          seat: p.seat || '', drink: p.drink || null,
          bubble: p.bubble || '', bubbleAt: p.bubbleAt || 0, ts: p.ts,
          moving: false, walk: 0, sway: 0
        });
      }
    });
    peers = next;
  }
  function applyRemoteMeta(remote) {
    try {
      var nm = normalizeMeta(remote);
      var sig = JSON.stringify(nm);
      if (sig === JSON.stringify(meta)) return;
      meta = nm;
      /* 게스트도 방의 행사 정보를 로컬에 저장 (다음에 로비에서 보임) */
      meta.gift.image = remote.gift && typeof remote.gift.image === 'string' ? remote.gift.image : meta.gift.image;
      persistMeta();
      updateAllMetaUI();
      if (modalState.open === 'admin') { /* 입력 중 덮어쓰기 방지 — 다음 렌더에 반영 */ }
      else if (modalState.open === 'gift') renderGiftModal();
    } catch (e) {}
  }
  function applyRemoteGuestbook(list) {
    try {
      /* 로컬과 원격을 id 기준 합집합 병합 (동시 작성 유실 방지) — 변한 게 없으면 DOM 손대지 않음 */
      var map = {};
      var merged = [];
      guestbook.forEach(function (g) { if (!map[g.id]) { map[g.id] = g; merged.push(g); } });
      var addedFromRemote = false;
      (list || []).forEach(function (g) {
        if (!g || !g.id || !g.text) return;
        if (!map[g.id]) {
          map[g.id] = g; merged.push(g); addedFromRemote = true;
        }
      });
      merged.sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });
      if (merged.length > 150) merged = merged.slice(-150);
      var before = JSON.stringify(guestbook);
      guestbook = merged;
      if (JSON.stringify(guestbook) !== before) {
        persistGuestbook();
        syncGuestbookList();
        if (modalState.open === 'guestbook' && addedFromRemote) {
          var le = $('gbList'); if (le) le.scrollTop = le.scrollHeight;
        }
      }
      /* 원격에 내 로컬 항목이 빠져 있으면 다시 올려 합류시킨다 */
      if (guestbook.length > (list || []).length && window.AwardsOnline && window.AwardsOnline.pushGuestbook) {
        window.AwardsOnline.pushGuestbook(guestbook);
      }
    } catch (e) {}
  }
  function applyRemoteFx(fx) {
    if (!fx || fx.kind !== 'award') return;
    if (fx.id && fx.id === lastLocalFxId) return;
    var idx = clamp(Number(fx.awardIndex) || 0, 0, Math.max(0, meta.awards.length - 1));
    playAwardFx(idx, true);
  }
  function onOnlineStatus(st) {
    onlineStatus = st;
    /* 👥 배지 & ⚙️ 게스트 숨김 */
    if (dom.onlineBadge) {
      if (st.joined) {
        dom.onlineBadge.textContent = String((st.peers ? st.peers.length : 0) + 1);
        dom.onlineBadge.classList.remove('hidden');
      } else dom.onlineBadge.classList.add('hidden');
    }
    var guest = !!(st.joined && !st.isOwner);
    if (dom.adminBtn) dom.adminBtn.classList.toggle('hidden', guest);
    if (guest && modalState.open === 'admin') closeModal();
    if (modalState.open === 'online') updateOnlineModalLive();
  }
  function initOnline() {
    if (!window.AwardsOnline) return;
    window.AwardsOnline.init({
      t: function (k, v) { return t(k, v); },
      toast: function (msg, ms) { showToast(msg, ms); },
      getMe: function () {
        return {
          nick: profile.nickname || t('ticket.guest'),
          avatar: profile.avatar || 'nekonin001',
          x: Math.round(player.x), y: Math.round(player.y), dir: player.dir,
          seat: player.seat || '',
          drink: drink ? { id: drink.id, pct: drink.pct } : null,
          bubble: player.bubble || '', bubbleAt: player.bubbleAt || 0
        };
      },
      getMeta: function () { return meta; },
      getGuestbook: function () { return guestbook; },
      applyMeta: applyRemoteMeta,
      applyGuestbook: applyRemoteGuestbook,
      applyFx: applyRemoteFx,
      onPeers: onPeersUpdate,
      onStatus: onOnlineStatus
    });
    onOnlineStatus(window.AwardsOnline.getStatus());
    window.AwardsOnline.boot();
  }

  /* ══════════════════════════════════════════════════════════════════════
     이벤트 바인딩 · 부팅
     ══════════════════════════════════════════════════════════════════════ */
  function cacheDom() {
    dom.screenLobby = $('screen-lobby');
    dom.screenMap = $('screen-map');
    dom.lobbyCanvas = $('lobbyCanvas');
    dom.lobbyInner = $('lobbyInner');
    dom.mapCanvas = $('mapCanvas');
    dom.lobbyThemeBtn = $('lobbyThemeBtn');
    dom.lobbyLangBtn = $('lobbyLangBtn');
    dom.lobbyTitle = $('lobbyTitle');
    dom.lobbySubtitle = $('lobbySubtitle');
    dom.lobbyThemes = $('lobbyThemes');
    dom.enterBtn = $('enterBtn');
    dom.hudTitle = $('hudTitle');
    dom.hudNow = $('hudNow');
    dom.themeBtn = $('themeBtn');
    dom.langBtn = $('langBtn');
    dom.onlineBtn = $('onlineBtn');
    dom.onlineBadge = $('onlineBadge');
    dom.ticketBtn = $('ticketBtn');
    dom.adminBtn = $('adminBtn');
    dom.ctxWrap = $('ctxWrap');
    dom.ctxBtn = $('ctxBtn');
    dom.drinkDock = $('drinkDock');
    dom.drinkDockName = $('drinkDockName');
    dom.drinkDockPct = $('drinkDockPct');
    dom.drinkDockFill = $('drinkDockFill');
    dom.drinkDockIcon = $('drinkDockIcon');
    dom.sipBtn = $('sipBtn');
    dom.reorderBtn = $('reorderBtn');
    dom.chatForm = $('chatForm');
    dom.chatInput = $('chatInput');
    dom.themePop = $('themePop');
    dom.themePopList = $('themePopList');
    dom.langPop = $('langPop');
    dom.langPopList = $('langPopList');
    dom.toast = $('toast');
    dom.modalRoot = $('modalRoot');
    dom.modalBackdrop = $('modalBackdrop');
    dom.modalPanel = $('modalPanel');
  }

  function bindGlobalEvents() {
    /* 로비 테마 버튼 */
    dom.lobbyThemes.addEventListener('click', function (e) {
      var b = e.target.closest('[data-theme-choice]');
      if (b) setTheme(b.getAttribute('data-theme-choice'));
    });
    dom.enterBtn.addEventListener('click', function () {
      if (!profile.nickname) { openAvatarModal('enter'); return; }
      enterMap();
      showToast(t('toast.welcome'), 3000);
    });
    /* 상단 🎨 🌐 */
    dom.lobbyThemeBtn.addEventListener('click', function (e) { e.stopPropagation(); togglePop(dom.themePop); });
    dom.lobbyLangBtn.addEventListener('click', function (e) { e.stopPropagation(); togglePop(dom.langPop); });
    dom.themeBtn.addEventListener('click', function (e) { e.stopPropagation(); togglePop(dom.themePop); });
    dom.langBtn.addEventListener('click', function (e) { e.stopPropagation(); togglePop(dom.langPop); });
    dom.themePop.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pop-theme]');
      if (b) setTheme(b.getAttribute('data-pop-theme'));
    });
    dom.langPop.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pop-lang]');
      if (b) setLang(b.getAttribute('data-pop-lang'));
    });
    document.addEventListener('pointerdown', function (e) {
      if (!dom.themePop.contains(e.target) && !dom.langPop.contains(e.target) &&
          !dom.themeBtn.contains(e.target) && !dom.langBtn.contains(e.target) &&
          !dom.lobbyThemeBtn.contains(e.target) && !dom.lobbyLangBtn.contains(e.target)) hidePops();
    });

    /* HUD 버튼 */
    dom.onlineBtn.addEventListener('click', openOnlineModal);
    dom.ticketBtn.addEventListener('click', openTicketModal);
    dom.adminBtn.addEventListener('click', openAdminModal);
    dom.ctxBtn.addEventListener('click', function () { performCtxAction(dom.ctxBtn.dataset.act); });
    dom.sipBtn.addEventListener('click', sipDrink);
    dom.reorderBtn.addEventListener('click', openDrinkModal);
    dom.chatForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = (dom.chatInput.value || '').trim();
      if (!text) return;
      player.bubble = text.slice(0, 60);
      player.bubbleAt = Date.now();
      dom.chatInput.value = '';
      if (window.AwardsOnline && window.AwardsOnline.requestPresence) window.AwardsOnline.requestPresence();
    });

    /* 모달 닫기 */
    dom.modalBackdrop.addEventListener('click', closeModal);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (modalState.open) { closeModal(); return; }
        if (!dom.themePop.classList.contains('hidden') || !dom.langPop.classList.contains('hidden')) { hidePops(); return; }
      }
      if (e.key === 's' && (e.ctrlKey || e.metaKey)) {
        var tag = (e.target && e.target.tagName) || '';
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') e.preventDefault();
      }
    });

    /* 맵 캔버스 탭/클릭 & 키보드 이동 */
    var downPt = null;
    dom.mapCanvas.addEventListener('pointerdown', function (e) {
      if (e.button != null && e.button !== 0) return;
      downPt = { x: e.clientX, y: e.clientY, t: Date.now() };
    });
    dom.mapCanvas.addEventListener('pointerup', function (e) {
      if (!downPt) return;
      var dx = e.clientX - downPt.x, dy = e.clientY - downPt.y;
      var moved = Math.sqrt(dx * dx + dy * dy);
      var dt = Date.now() - downPt.t;
      downPt = null;
      if (moved <= 12 && dt <= 700) {
        var rect = dom.mapCanvas.getBoundingClientRect();
        handleMapTap(e.clientX - rect.left, e.clientY - rect.top);
      }
    });
    dom.mapCanvas.addEventListener('pointercancel', function () { downPt = null; });
    var KEYMAP = { ArrowUp: 'up', KeyW: 'up', w: 'up', W: 'up', ArrowDown: 'down', KeyS: 'down', s: 'down', S: 'down', ArrowLeft: 'left', KeyA: 'left', a: 'left', A: 'left', ArrowRight: 'right', KeyD: 'right', d: 'right', D: 'right' };
    var KEYNAME = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
    window.addEventListener('keydown', function (e) {
      if (modalState.open) return;
      var tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      var dir = KEYMAP[e.code] || KEYNAME[e.key];
      if (dir) { keys[dir] = true; e.preventDefault(); }
    });
    window.addEventListener('keyup', function (e) {
      var dir = KEYMAP[e.code] || KEYNAME[e.key];
      if (dir) { keys[dir] = false; }
    });
    window.addEventListener('blur', function () { keys = {}; });
    window.addEventListener('resize', function () { resizeMapCanvas(); computeCamera(); });
    window.addEventListener('orientationchange', function () { resizeMapCanvas(); computeCamera(); });

    /* 저장 방지 (일반 우클릭·드래그·길게 누르기) — 공식 저장 버튼은 JS 다운로드라 정상 동작 */
    document.addEventListener('contextmenu', function (e) {
      var tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      e.preventDefault();
    });
    document.addEventListener('dragstart', function (e) {
      var tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      e.preventDefault();
    });
    document.addEventListener('selectstart', function (e) {
      var tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      e.preventDefault();
    });
    dom.mapCanvas.addEventListener('touchstart', function (e) { /* 길게 눌러 저장 방지 — pointer 이벤트로 탭 처리 */ }, { passive: true });
  }

  /* ────────────────────────────── 프레임 루프 ────────────────────────────── */
  function frame(tNow) {
    requestAnimationFrame(frame);
    var dt = lastFrameT ? Math.min(0.05, (tNow - lastFrameT) / 1000) : 0.016;
    lastFrameT = tNow;
    if (currentScreen === 'lobby') {
      drawLobby(tNow);
    } else {
      updateMap(dt, tNow);
      drawMap(tNow);
    }
  }

  /* ────────────────────────────── 부팅 ────────────────────────────── */
  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    try {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(function (reg) {
        try { reg.update(); } catch (e) {}
      }).catch(function () {});
    } catch (e) {}
  }
  function boot() {
    cacheDom();
    loadState();
    pal = PALETTES[themeId] || PALETTES.royal;
    document.documentElement.setAttribute('data-theme', themeId);
    loadSprites();
    buildGround();
    applyI18n();
    syncThemeButtons();
    resizeMapCanvas();
    bindGlobalEvents();
    initOnline();
    updateDrinkDock();
    requestAnimationFrame(frame);
    /* 폰트 로드 후 캔버스 텍스트 갱신용 재드로우 */
    try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { /* 연속 루프가 자동 반영 */ }); } catch (e) {}
    if (document.readyState === 'complete') registerSW();
    else window.addEventListener('load', registerSW, { once: true });
    window.__awardsReady = true;
  }

  /* ────────────────────────────── 디버그 / 테스트 API ────────────────────────────── */
  window.Awards = {
    version: VERSION,
    getState: function () {
      var st = (window.AwardsOnline && window.AwardsOnline.getStatus) ? window.AwardsOnline.getStatus() : null;
      return {
        screen: currentScreen, theme: themeId, lang: lang, modal: modalState.open,
        adminTab: modalState.adminTab,
        meta: {
          title: meta.title, subtitle: meta.subtitle, date: meta.date, screenLine: meta.screenLine,
          currentAward: meta.currentAward,
          awards: meta.awards.map(function (a) { return { id: a.id, name: a.name, winner: a.winner, comment: a.comment }; }),
          gift: { title: meta.gift.title, message: meta.gift.message, allowGiftDownload: !!meta.gift.allowGiftDownload, hasImage: !!meta.gift.image, imageLen: (meta.gift.image || '').length }
        },
        screenText: { line: currentScreenLine(), award: currentAwardName() },
        profile: { avatar: profile.avatar, nickname: profile.nickname, ticketSeat: profile.ticketSeat },
        player: {
          x: Math.round(player.x * 10) / 10, y: Math.round(player.y * 10) / 10, dir: player.dir,
          moving: player.moving, seat: player.seat, sway: player.sway, walk: player.walk,
          bubble: player.bubble, bubbleAt: player.bubbleAt, speech: player.speech || ''
        },
        drink: drink ? { id: drink.id, pct: drink.pct } : null,
        confetti: confetti.length,
        spotlightBoost: Math.round(spotlightBoost * 100) / 100,
        podiumSpeech: podiumSpeech ? { text: podiumSpeech.text, until: podiumSpeech.until } : null,
        guestbook: guestbook.map(function (g) { return { id: g.id, name: g.name, avatar: g.avatar, text: g.text, ts: g.ts }; }),
        giftClaimed: giftClaimed,
        overlaysDrawn: overlayDrawn, overlaysCulled: overlayCulled,
        zoom: zoom, cam: { x: Math.round(cam.x), y: Math.round(cam.y) },
        ctxAction: dom.ctxBtn ? dom.ctxBtn.dataset.act : '',
        peers: peers.map(function (p) { return { uid: p.uid, nick: p.nick, avatar: p.avatar, x: p.x, y: p.y, tx: p.tx, ty: p.ty, dir: p.dir, seat: p.seat, drink: p.drink, bubble: p.bubble, bubbleAt: p.bubbleAt }; }),
        online: st ? { joined: st.joined, code: st.code, owner: st.owner, uid: st.uid, connecting: st.connecting, error: st.error, errorQuota: st.errorQuota, isOwner: st.isOwner, peerCount: st.peers ? st.peers.length : 0, max: st.max } : null,
        adminBtnHidden: dom.adminBtn ? dom.adminBtn.classList.contains('hidden') : null
      };
    },
    enterMap: function () { enterMap(); },
    backToLobby: backToLobby,
    openModal: function (kind) {
      if (kind === 'avatar') openAvatarModal(profile.nickname ? 'edit' : 'enter');
      else if (kind === 'ticket') openTicketModal();
      else if (kind === 'drink') openDrinkModal();
      else if (kind === 'gift') openGiftModal();
      else if (kind === 'photo') openPhotoModal();
      else if (kind === 'guestbook') openGuestbookModal();
      else if (kind === 'admin') openAdminModal();
      else if (kind === 'online') openOnlineModal();
    },
    closeModal: closeModal,
    setTheme: setTheme, setLang: setLang,
    teleport: function (x, y, dir) {
      if (player.seat) standUp(true);
      walkTarget = null; pendingHotspot = null;
      player.x = x; player.y = y; if (dir) player.dir = dir;
      computeCamera();
      if (window.AwardsOnline && window.AwardsOnline.updatePos) window.AwardsOnline.updatePos(player.x, player.y, player.dir);
    },
    gotoHotspot: function (id) {
      var hs = HOTSPOTS[id];
      if (!hs) return false;
      if (player.seat) standUp(true);
      walkTarget = null; pendingHotspot = null;
      player.x = hs.usePt.x; player.y = hs.usePt.y;
      computeCamera();
      if (window.AwardsOnline && window.AwardsOnline.updatePos) window.AwardsOnline.updatePos(player.x, player.y, player.dir);
      return true;
    },
    gotoSeat: function (id) {
      var s = seatById(id); if (!s) return false;
      if (player.seat) standUp(true);
      walkTarget = null; pendingHotspot = null;
      player.x = s.sx; player.y = s.sy + 26;
      computeCamera();
      return true;
    },
    sitSeat: sitSeat, standUp: standUp,
    triggerHotspot: triggerHotspot,
    acceptanceSpeech: acceptanceSpeech,
    announceAward: announceAward, announceNextAward: announceNextAward,
    orderDrink: orderDrink, sipDrink: sipDrink,
    addGuestbookMessage: addGuestbookMessage,
    spawnConfetti: spawnConfetti,
    getHotspots: function () {
      var o = {};
      Object.keys(HOTSPOTS).forEach(function (k) { o[k] = { rect: HOTSPOTS[k].rect, usePt: HOTSPOTS[k].usePt }; });
      return o;
    },
    getSeats: function () { return SEATS.map(function (s) { return { id: s.id, sx: s.sx, sy: s.sy }; }); },
    worldToScreen: function (wx, wy) { return { x: (wx - cam.x) * zoom + vw / 2, y: (wy - cam.y) * zoom + vh / 2 }; },
    screenToWorld: function (sx, sy) { return { x: (sx - vw / 2) / zoom + cam.x, y: (sy - vh / 2) / zoom + cam.y }; },
    showToast: showToast
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
