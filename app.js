/* ════════════════════════════════════════════════════════════════════════
   🏆 온라인 시상식 무대 v2.7 — app.js
   · 로비(아치·레드카펫·전구) → 시상식 무대 & 관객석 탑다운 도트 맵
   · 무대(커튼·대형 스크린·스포트라이트·연단·트로피) · 레드카펫 · 관객석 16석
   · 웰컴 드링크 바 · 웰컴 기프트 데스크 · 포토월 · 축하 방명록 · VIP 초대권
   · 주최자 관리(행사 정보·시상 부문·무대 스크린·웰컴 기프트·데이터) · 기본 테마 단일 고정(v2.3) · 4언어 UI
   · v2.0: 모바일 가상 조이스틱 · 📺 무대 보기(유튜브/PPT/이미지 슬라이드/디스코드)
     · 💬 채팅 패널 · 🎤 직접 입력 수상 소감 · 빠른 감정표현 8종(통통 바운스)
     · 💐 꽃 / 🍅 토마토 던지기 · 🎤 MC 지정 · 🏆 상 건네기
   · v2.1: Web Audio API 합성 효과음(외부 오디오 파일 0) — 🔊/🔇 음소거 토글
     · 꽃/토마토 던지기 · 감정표현 8종 · 🏆 수상 팡파르(상 건네기·부문 발표·수상 소감)
     · 원격 수신 이벤트도 함께 재생(동시 다발 쓰로틀) · 미지원/차단 환경 무음 폴백
   · v2.2: 내장 배경음악(BGM) assets/bgm.m4a — <audio loop preload="none"> 자동 반복,
     · 🎵 BGM 토글(🔊 SFX 와 독립 · awards_v1_bgm 기억) · 첫 사용자 제스처에서 시작
     · YouTube(무대 보기·🎬 영상 창·미니 BGM 바) 중에는 자동 pause → 닫으면 복귀
     · 🥁 두구두구 발표는 실제 드럼롤 MP3(assets/drumroll.mp3 · 사용자 제공) 우선 → 실패 시 합성 폴백
   · v2.3: 테마는 기본(로열 골드 · 레드·골드) 단일 고정 — 다른 테마 UI/저장값 무시
     · 로비(첫 화면) 진입 즉시 내장 BGM 재생 시도(자동재생 허용 시 바로 · 차단 시 0에러로 대기 → 첫 터치 1번에 재생)
     · 로비 🎵 BGM 제어 버튼(ON/OFF + 재생 중 표시) — 맵 HUD 🎵 과 awards_v1_bgm 상태 공유 · 기기별 독립
   · v2.4: 🏆 상 수령(상 건네기·수상) 효과음 = 실제 MP3(assets/award.mp3 · 4.164초 · 113KB) 우선 → 실패 시 합성 팡파르 폴백
     · 드럼롤 재생 중 수상 시 드럼롤 정지 후 재생 · 🔊/🔇 SFX 토글 연동 · 연속 수상 시 currentTime=0 재시작
     · 부사회자(지정 MC) 스크린 클릭 시 이전↔다음 깜빡임 수정: 화면 전환 순서 번호(meta.screenSeq)로
       낡은 스냅샷이 낙관적 전환을 되돌리지 않게 함
   · v2.6: 💬 채팅 50개 핑퐁(무한 재정렬) 근본 수정
     · applyRemoteChat 이 원격 배열(keys.chat)의 순서를 단일 기준으로 사용(로컬 _at 정렬 제거)
     · evictedChatIds(최대 300개 FIFO) — 50개 창 밖으로 밀려난 메시지는 절대 되살아나지 않음
     · 원격에 없는 '내 메시지'만 최근 15초·메시지당 최대 2회 재전송(남의 메시지·밀려난 메시지 재전송 0)
   · v2.7: 🏆 공동수상 — 상 건네기 대상자를 체크박스로 여러 명 선택(무대 전체 옵션 유지)
     · 1명이면 기존 단독 수상과 동일 · 2명 이상이면 '공동수상' 배지 + ' · '로 합친 이름(자동 줄바꿈·축소)
     · fx 에 targetUids/targetNicks 배열(하위 호환 targetUid/targetNick 유지) · 대상자 전원 트로피·컨페티·award.mp3
     · meta.result 에 winner 합성 문자열 + winners 배열 저장(늦은 접속자·새로고침 복원)
   · 실시간 온라인(online.js · awards/{roomCode}) 훅 연결
   · 모든 배경·무대·커튼·의자·소품·UI는 Canvas/CSS 코드로 직접 그림 (AI 이미지 0)
   ════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ────────────────────────────── 기본 상수 ────────────────────────────── */
  var W = 960, H = 1280;
  var VERSION = '2.7';
  var LS = {
    meta: 'awards_v1_meta',
    profile: 'awards_v1_profile',
    guestbook: 'awards_v1_guestbook',
    theme: 'awards_v1_theme',
    lang: 'awards_v1_lang',
    claimed: 'awards_v1_gift_claimed',
    sfx: 'awards_v1_sfx',
    bgm: 'awards_v1_bgm'
  };
  /* v2.3 — 테마는 기본(로열 골드) 단일 고정. 예전 저장값·외부 값은 모두 무시한다 */
  var DEFAULT_THEME = 'royal';
  var LANG_IDS = ['ko', 'en', 'ja', 'zh'];
  var LANG_FLAG = { ko: '🇰🇷', en: '🇺🇸', ja: '🇯🇵', zh: '🇨🇳' };
  var DIR_ROW = { down: 0, left: 1, right: 2, up: 3 };
  var PLAYER_SPEED = 240;      /* px/s — 쾌적한 이동 속도 */
  var PEER_SPEED = 280;        /* px/s — 타인 위치 보간 이동 속도 */
  var PLAYER_R = 12;
  var SWAY_AMP = 0.04;         /* ±0.04rad 부드러운 걷기 흔들림 */
  var INTERACT_REACH = 66;
  var SPRITE_SCALE = 2;        /* 32×32 → 64px */

  /* ── v2.0 상수 ── */
  var REACTIONS = [
    { emoji: '🖕', text: '이의있음!' },
    { emoji: '🫶', text: '사랑해~' },
    { emoji: '👏', text: '축하해~' },
    { emoji: '👍', text: '좋은데?' },
    { emoji: '👎', text: '우~' },
    { emoji: '🎉', text: '대박!' },
    { emoji: '😲', text: '어머나!' },
    { emoji: '😄', text: 'ㅋㅋㅋ' }
  ];
  var THROW_COOLDOWN_MS = 600;
  var CHAT_MAX = 50;
  var CHAT_REPAIR_MS = 15000;        /* v2.5 — 동시 채팅 유실 복구: 원격에 없는 '방금 보낸' 내 메시지를 다시 올리는 기간 */
  var CHAT_EVICT_MAX = 300;          /* v2.6 — 50개 창 밖으로 밀려난 메시지 ID 기억 상한(FIFO) */
  var CHAT_REPAIR_MAX_TRIES = 2;     /* v2.6 — 50개 창이 찬 상태: 원격에 없는 내 메시지 재전송은 메시지당 최대 2회(핑퐁 0회 보장) */
  var CHAT_REPAIR_OPEN_TRIES = 12;   /* v2.6 — 50개 창이 아직 안 찬 상태: 8명 동시 전송 합집합 수렴를 위한 회차 여유(15초 창 안에서만) */
  var SLIDE_MAX = 15;
  var SCREEN_KINDS = ['title', 'youtube', 'gsheet', 'slides', 'discord'];
  var GOLD_CONFETTI = ['#ffd84d', '#ffe9a8', '#f2c95e', '#fff7d6', '#e0b53a', '#ffffff'];
  var JOY_LS = 'awards_v1_joy';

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
  /* v2.1 — 연단 고체(걸음 막기)는 아래 받침대 영역만 — 뒤쪽 무대 통로(312~344)를 자유롭게 걸을 수 있게 축소 */
  var PODIUM = { x: 452, y: 356, w: 56, h: 26 };
  /* 그리기 기준선(footY) = 연단 앞쪽 바닥선: 뒤에 선 캐릭터는 연단·트로피에 가려지고 앞에 서면 캐릭터가 앞에 그려짐 */
  var PODIUM_FOOT_Y = 384;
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
    photo: { id: 'photo', rect: PHOTO_WALL, usePt: { x: 845, y: 514 }, ctxKey: 'ctx.photo' }
  };
  /* v2.1 — 연단 위 [🎤 수상 소감 말하기] 버튼·별도 소감 팝업 제거: 이제 모두 하단 채팅 입력창으로 말해요 */
  var HOTSPOT_ORDER = ['drink', 'gift', 'guestbook', 'photo'];
  var SPAWN = { x: 480, y: 1176 };
  var CAM_PAD = 90;

  /* ── 팔레트 (v2.3 — 기본 로열 골드 단일 고정 · 레드·골드) ── */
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
    }
  };

  /* ────────────────────────────── 상태 ────────────────────────────── */
  var lang = 'ko';
  var themeId = DEFAULT_THEME;
  var pal = PALETTES[DEFAULT_THEME];
  var currentScreen = 'lobby';
  var modalState = { open: null, adminTab: 'event', editingAwardId: null, deleteConfirmId: null, resetConfirm: false, gbSig: '', avatar: null, photo: { bg: 'gold', frame: 'star' }, adminGiftDraft: null, adminScreenDraft: null, giveDraft: null };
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

  /* ── v2.0 상태 ── */
  var chatLog = [];
  var chatSeenIds = {};
  var chatInitDone = false;
  var chatEvictedIds = {};            /* v2.6 — 50개 밖으로 밀려난 메시지 id → true (되살아나지 않게 차단) */
  var chatEvictedQueue = [];          /* v2.6 — evicted FIFO 순서(최대 CHAT_EVICT_MAX개) */
  var chatRepairTries = {};           /* v2.6 — 메시지 id별 재전송 시도 횟수(최대 CHAT_REPAIR_MAX_TRIES) */
  var chatRepairCaps = {};            /* v2.6 — 메시지 id별 재전송 상한(창이 찬 상태에서 시도한 메시지는 2회로 고정) */
  var chatRepairTimer = null;         /* v2.6 — 내 메시지 재전송 예약 타이머(한 번에 하나) */
  var chatLastPushAt = 0;             /* v2.6 — 마지막 pushChat 호출 시각(online.js 350ms 디바운스와 겹치면 재전송 횟수로 세지 않음) */
  var chatLastRemoteIds = {};         /* v2.6 — 마지막으로 받은 원격 채팅 id 집합(재전송 시점 판단용) */
  var chatLastRemoteCount = 0;        /* v2.6 — 마지막으로 받은 원격 채팅 개수(50개 창 포화 판정) */
  var chatStateRoom = '';             /* v2.6 — 방 퇴장/이동 시 복구 상태를 초기화하기 위한 방 코드 */
  var appliedFxIds = {};
  var screenFlash = null;
  var trophies = {};
  var speechFx = {};
  var projectiles = [];
  var bursts = [];
  var lastThrowAt = 0;
  var throwCount = 0;
  var stageViewOpen = false;
  var stageViewSize = { w: 0, h: 0, dpr: 0 };
  var slideImgCache = {};
  var joystick = { on: true, active: false, pid: null, vecX: 0, vecY: 0, force: false };
  var chatPanelOpen = false;
  var chatPanelSig = '';
  var chatUnread = 0;
  var mediaHintHidden = false;
  var onlineModalSig = '';
  var seqRoomCode = '';               /* v2.5 — meta.screenSeq 를 신뢰하는 방 코드 (다른 방의 옛 screenSeq 가 새 방 화면을 막지 않게) */
  /* v2.1 상태 */
  var nickCache = {};                 /* uid → 마지막으로 확인한 유효 닉네임 (빈값·게스트 기본값이 덮지 못하게) */
  var svReactions = [];               /* 무대 보기 플로팅 리액션 배지 */
  var videoModalOpen = false;         /* 🎬 영상 창 띄우기 모달 */
  var bgm = { closed: false, collapsed: false, hintHidden: false, sig: '', id: '' };   /* 유튜브 미니 BGM 바 */
  /* v2.2 상태 — 내장 배경음악(assets/bgm.m4a) */
  var BGM_VOLUME = 0.28;
  var bgmBuiltin = {
    audio: null, on: true, gestureSeen: false, pending: false,
    bootAttempted: false, needGesture: false,
    blocked: 0, plays: 0, pauses: 0, errors: 0, unavailable: false,
    lastError: '', lastReason: '', endedCount: 0
  };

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
  function rawSfxIsOff() { var r = lsGetRaw(LS.sfx); return r === 'false' || r === '"false"' || r === 'off'; }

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

  /* ══════════════════════════════════════════════════════════════════════
     v2.1 — Web Audio API 합성 효과음 엔진 (외부 오디오 파일 0 · 순수 브라우저 합성)
     · 모든 소리는 Oscillator / Filtered Noise / Gain 엔벨로프를 실시간 합성
     · AudioContext 는 첫 사용자 제스처(포인터·터치·키보드·클릭)에서만 생성·resume
     · 미지원·차단 환경에서는 에러/경고 없이 조용히 무음 폴백
     · 원격 이벤트 동시 다발 시 전역/종류별 쓰로틀 + 동시 발성 상한으로 찢어짐 방지
     ══════════════════════════════════════════════════════════════════════ */
  var SFX_MASTER_GAIN = 0.85;      /* 각 음색 피크 ≤ ~0.15, 합성 피크 ~0.2 이하 — 귀 아프지 않게 */
  var SFX_ARRIVE_SEC = 0.76;       /* 던지기 비행 시간(760ms)과 동일 — 도착음은 같은 타임라인에 예약 */
  var SFX_REMOTE_GAP_MS = 45;      /* 원격 이벤트 전역 쓰로틀 */
  var SFX_REMOTE_KIND_MS = 90;     /* 같은 원격 소리 연속 방지 */
  var SFX_MAX_VOICES = 14;         /* 동시 발성 상한 */
  var SFX_REACT_KEYS = ['react0', 'react1', 'react2', 'react3', 'react4', 'react5', 'react6', 'react7'];
  var sfx = {
    on: true, ctx: null, master: null, noise: null,
    unavailable: false, unlocked: false,
    lastAny: -1e9, lastKind: {}, voices: 0,
    calls: {}, attempts: {}, skipped: 0, errors: 0, lastError: '', lastPlayed: ''
  };
  function sfxNowMs() {
    try { return (window.performance && performance.now) ? performance.now() : Date.now(); } catch (e) { return Date.now(); }
  }
  function sfxSkip() { sfx.skipped++; return false; }
  function sfxAC() {
    if (sfx.ctx) return sfx.ctx;
    if (sfx.unavailable) return null;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { sfx.unavailable = true; return null; }
      var ctx = new AC();
      var master = ctx.createGain();
      try { master.gain.value = sfx.on ? SFX_MASTER_GAIN : 0; } catch (e0) {}
      master.connect(ctx.destination);
      var rate = ctx.sampleRate || 44100;
      var len = Math.max(1, Math.floor(rate * 0.5));
      var buf = ctx.createBuffer(1, len, rate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      sfx.ctx = ctx; sfx.master = master; sfx.noise = buf;
      return ctx;
    } catch (e) {
      sfx.unavailable = true; sfx.errors++;
      try { sfx.lastError = String((e && e.message) || e); } catch (e2) {}
      return null;
    }
  }
  /* 첫 사용자 제스처에서만 호출 — 여기서 AudioContext 생성/재개 */
  function sfxUnlock() {
    if (sfx.unavailable) return;
    try {
      var ctx = sfxAC();
      if (!ctx) return;
      if (ctx.state === 'suspended' && ctx.resume) {
        var p = ctx.resume();
        if (p && p.catch) p.catch(function () {});
      }
      sfx.unlocked = true;
    } catch (e) {
      sfx.errors++;
      try { sfx.lastError = String((e && e.message) || e); } catch (e2) {}
    }
  }
  function bindSfxUnlock() {
    var opts = { capture: true, passive: true };
    ['pointerdown', 'touchstart', 'keydown', 'click'].forEach(function (ev) {
      try { window.addEventListener(ev, sfxUnlock, opts); } catch (e) {}
    });
  }
  /* ── 합성 프리미티브 ── */
  function sfxCurve(param, t, peak, attack, decay) {
    var a = Math.max(0.001, attack), d = Math.max(0.01, decay);
    param.setValueAtTime(0.0001, t);
    param.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    param.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  function sfxTone(ctx, out, o) {
    var t = o.t, dur = o.dur || 0.15, vol = o.vol == null ? 0.1 : o.vol;
    var att = o.attack == null ? 0.005 : o.attack;
    var osc = ctx.createOscillator();
    osc.type = o.type || 'sine';
    try { osc.frequency.setValueAtTime(Math.max(1, o.f), t); } catch (e) { try { osc.frequency.value = o.f; } catch (e1) {} }
    if (o.f2) {
      try { osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f2), t + (o.glide || dur)); } catch (e2) {}
    }
    var g = ctx.createGain();
    sfxCurve(g.gain, t, vol, att, dur);
    if (o.lp) {
      var f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      try { f.frequency.setValueAtTime(o.lp, t); } catch (e3) {}
      if (o.lp2) { try { f.frequency.exponentialRampToValueAtTime(Math.max(20, o.lp2), t + dur); } catch (e4) {} }
      if (f.Q) { try { f.Q.setValueAtTime(o.q == null ? 0.8 : o.q, t); } catch (e5) {} }
      osc.connect(f); f.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(out);
    osc.start(t); osc.stop(t + att + dur + 0.04);
    return osc;
  }
  function sfxNoiseBurst(ctx, out, o) {
    var t = o.t, dur = o.dur || 0.08, vol = o.vol == null ? 0.08 : o.vol;
    var att = o.attack == null ? 0.003 : o.attack;
    var src = ctx.createBufferSource();
    src.buffer = sfx.noise;
    var flt = ctx.createBiquadFilter();
    flt.type = o.type || 'bandpass';
    try { flt.frequency.setValueAtTime(Math.max(20, o.f || 1200), t); } catch (e0) {}
    if (o.f2) { try { flt.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + dur); } catch (e1) {} }
    if (flt.Q) { try { flt.Q.setValueAtTime(o.q == null ? 0.9 : o.q, t); } catch (e2) {} }
    var g = ctx.createGain();
    sfxCurve(g.gain, t, vol, att, dur);
    src.connect(flt); flt.connect(g); g.connect(out);
    src.start(t); src.stop(t + att + dur + 0.05);
    return src;
  }
  /* 반짝 차임(벨): 사인 + 한 옥타브 위 배음 */
  function sfxBell(ctx, out, t, f, vol, dur) {
    dur = dur || 0.24;
    sfxTone(ctx, out, { type: 'sine', f: f, t: t, dur: dur, vol: vol, attack: 0.004 });
    sfxTone(ctx, out, { type: 'sine', f: f * 2, t: t, dur: dur * 0.6, vol: vol * 0.3, attack: 0.004 });
  }
  /* 💐 꽃 던지기 — 상승 스윕(휙~) + 도착 반짝 차임 */
  function sfxThrowFlower(ctx, out, t) {
    sfxNoiseBurst(ctx, out, { t: t, dur: 0.24, vol: 0.085, type: 'bandpass', f: 520, f2: 2800, q: 1.3, attack: 0.07 });
    sfxTone(ctx, out, { type: 'triangle', f: 392, f2: 988, glide: 0.24, t: t, dur: 0.24, vol: 0.05, attack: 0.07 });
    var a = t + SFX_ARRIVE_SEC;
    sfxBell(ctx, out, a, 1318.51, 0.07, 0.22);
    sfxBell(ctx, out, a + 0.055, 1567.98, 0.065, 0.22);
    sfxBell(ctx, out, a + 0.11, 2093.00, 0.06, 0.26);
    sfxBell(ctx, out, a + 0.165, 2637.02, 0.045, 0.28);
    sfxNoiseBurst(ctx, out, { t: a + 0.01, dur: 0.05, vol: 0.03, type: 'highpass', f: 5200, q: 0.7 });
    return 1450;
  }
  /* 🍅 토마토 던지기 — 상승 스윕(휙~) + 도착 로우패스 노이즈 퍽/철퍽! */
  function sfxThrowTomato(ctx, out, t) {
    sfxNoiseBurst(ctx, out, { t: t, dur: 0.24, vol: 0.08, type: 'bandpass', f: 380, f2: 1500, q: 1.1, attack: 0.075 });
    sfxTone(ctx, out, { type: 'triangle', f: 294, f2: 622, glide: 0.24, t: t, dur: 0.24, vol: 0.045, attack: 0.075 });
    var a = t + SFX_ARRIVE_SEC;
    sfxNoiseBurst(ctx, out, { t: a, dur: 0.17, vol: 0.17, type: 'lowpass', f: 1100, f2: 160, q: 0.7, attack: 0.003 });
    sfxTone(ctx, out, { type: 'sine', f: 150, f2: 52, glide: 0.15, t: a, dur: 0.16, vol: 0.15, attack: 0.003 });
    sfxNoiseBurst(ctx, out, { t: a + 0.02, dur: 0.09, vol: 0.05, type: 'bandpass', f: 700, f2: 320, q: 1.4 });
    return 1300;
  }
  /* 감정표현 8종 — 각각 구별되는 짧은 소리 */
  var SFX_REACT_FNS = [
    /* 0 🖕 이의있음! — 짧고 단호한 2음 버저/삡! */
    function (ctx, out, t) {
      sfxTone(ctx, out, { type: 'sawtooth', f: 233.08, t: t, dur: 0.11, vol: 0.10, attack: 0.004, lp: 1300, q: 2.2 });
      sfxTone(ctx, out, { type: 'square', f: 116.54, t: t, dur: 0.11, vol: 0.04, attack: 0.004, lp: 900 });
      sfxTone(ctx, out, { type: 'sawtooth', f: 155.56, t: t + 0.13, dur: 0.17, vol: 0.11, attack: 0.004, lp: 1100, q: 2.2 });
      sfxTone(ctx, out, { type: 'square', f: 77.78, t: t + 0.13, dur: 0.17, vol: 0.04, attack: 0.004, lp: 800 });
      return 420;
    },
    /* 1 🫶 사랑해~ — 따뜻한 상승 벨 2음 */
    function (ctx, out, t) {
      sfxBell(ctx, out, t, 523.25, 0.10, 0.34);
      sfxBell(ctx, out, t + 0.15, 659.25, 0.11, 0.46);
      sfxTone(ctx, out, { type: 'triangle', f: 261.63, t: t, dur: 0.5, vol: 0.03, attack: 0.04 });
      return 760;
    },
    /* 2 👏 축하해~ — 짧은 필터 노이즈 박수 3연타 */
    function (ctx, out, t) {
      sfxNoiseBurst(ctx, out, { t: t, dur: 0.05, vol: 0.12, type: 'bandpass', f: 1650, q: 1.2, attack: 0.002 });
      sfxNoiseBurst(ctx, out, { t: t + 0.085, dur: 0.05, vol: 0.12, type: 'bandpass', f: 1850, q: 1.2, attack: 0.002 });
      sfxNoiseBurst(ctx, out, { t: t + 0.17, dur: 0.055, vol: 0.13, type: 'bandpass', f: 1550, q: 1.2, attack: 0.002 });
      return 330;
    },
    /* 3 👍 좋은데? — 밝은 2음 딩동 */
    function (ctx, out, t) {
      sfxBell(ctx, out, t, 783.99, 0.10, 0.22);
      sfxBell(ctx, out, t + 0.15, 659.25, 0.11, 0.34);
      return 620;
    },
    /* 4 👎 우~ — 내려가는 부우~ 사운드 */
    function (ctx, out, t) {
      sfxTone(ctx, out, { type: 'sawtooth', f: 246.94, f2: 110, glide: 0.42, t: t, dur: 0.46, vol: 0.10, attack: 0.035, lp: 700, lp2: 420, q: 3 });
      sfxTone(ctx, out, { type: 'triangle', f: 123.47, f2: 55, glide: 0.42, t: t, dur: 0.46, vol: 0.07, attack: 0.035 });
      return 540;
    },
    /* 5 🎉 대박! — 밝은 아르페지오 + 팝 */
    function (ctx, out, t) {
      sfxTone(ctx, out, { type: 'sine', f: 420, f2: 90, glide: 0.09, t: t, dur: 0.1, vol: 0.11, attack: 0.002 });
      sfxNoiseBurst(ctx, out, { t: t, dur: 0.035, vol: 0.05, type: 'highpass', f: 1800, q: 0.8 });
      var notes = [523.25, 659.25, 783.99, 1046.50];
      for (var i = 0; i < notes.length; i++) {
        sfxTone(ctx, out, { type: 'triangle', f: notes[i], t: t + 0.02 + i * 0.065, dur: 0.2, vol: 0.085, attack: 0.004 });
        sfxTone(ctx, out, { type: 'sine', f: notes[i] * 2, t: t + 0.02 + i * 0.065, dur: 0.12, vol: 0.025, attack: 0.004 });
      }
      return 560;
    },
    /* 6 😲 어머나! — 짧은 상승 놀람음 */
    function (ctx, out, t) {
      sfxTone(ctx, out, { type: 'sine', f: 420, f2: 1040, glide: 0.2, t: t, dur: 0.22, vol: 0.11, attack: 0.008 });
      sfxTone(ctx, out, { type: 'triangle', f: 210, f2: 520, glide: 0.2, t: t, dur: 0.22, vol: 0.045, attack: 0.008 });
      return 300;
    },
    /* 7 😄 ㅋㅋㅋ — 통통 3연타 칩튠 */
    function (ctx, out, t) {
      var seq = [[659.25, 0.00, 0.065], [783.99, 0.095, 0.065], [1046.50, 0.19, 0.11]];
      for (var i = 0; i < seq.length; i++) {
        sfxTone(ctx, out, { type: 'square', f: seq[i][0], t: t + seq[i][1], dur: seq[i][2], vol: 0.065, attack: 0.003, lp: 3200, q: 0.9 });
        sfxTone(ctx, out, { type: 'triangle', f: seq[i][0] / 2, t: t + seq[i][1], dur: seq[i][2], vol: 0.035, attack: 0.003 });
      }
      return 380;
    }
  ];
  /* 🏆 수상 팡파르 — 3음 상승 팡파르 + 도착 화음 + 반짝 차임 + 짧은 박수·폭죽 텍스처 */
  function sfxFanfare(ctx, out, t, soft) {
    var v = soft ? 0.6 : 1;
    /* 3음 상승 팡파르: 도–미–솔 */
    sfxTone(ctx, out, { type: 'triangle', f: 523.25, t: t, dur: 0.16, vol: 0.10 * v, attack: 0.005 });
    sfxTone(ctx, out, { type: 'square', f: 523.25, t: t, dur: 0.1, vol: 0.02 * v, attack: 0.005, lp: 2400 });
    sfxTone(ctx, out, { type: 'triangle', f: 659.25, t: t + 0.10, dur: 0.16, vol: 0.10 * v, attack: 0.005 });
    sfxTone(ctx, out, { type: 'square', f: 659.25, t: t + 0.10, dur: 0.1, vol: 0.02 * v, attack: 0.005, lp: 2600 });
    sfxTone(ctx, out, { type: 'triangle', f: 783.99, t: t + 0.20, dur: 0.18, vol: 0.105 * v, attack: 0.005 });
    sfxTone(ctx, out, { type: 'square', f: 783.99, t: t + 0.20, dur: 0.12, vol: 0.02 * v, attack: 0.005, lp: 2800 });
    /* 도착 화음 (도·미·솔·도) */
    var ct = t + 0.31;
    var chord = [523.25, 659.25, 783.99, 1046.50];
    for (var i = 0; i < chord.length; i++) {
      sfxTone(ctx, out, { type: 'triangle', f: chord[i], t: ct, dur: 0.62, vol: 0.036 * v, attack: 0.012 });
    }
    sfxTone(ctx, out, { type: 'sine', f: 1046.50, t: ct, dur: 0.7, vol: 0.022 * v, attack: 0.012 });
    /* 반짝 차임 */
    var ch = [1318.51, 1567.98, 2093.00, 2637.02];
    for (var j = 0; j < ch.length; j++) {
      sfxBell(ctx, out, ct + 0.06 + j * 0.075, ch[j], 0.04 * v, 0.24);
    }
    /* 짧은 박수 3연타 + 폭죽 텍스처 */
    for (var c = 0; c < 3; c++) {
      sfxNoiseBurst(ctx, out, { t: ct + 0.02 + c * 0.075, dur: 0.045, vol: 0.045 * v, type: 'bandpass', f: 1700 + c * 220, q: 1.1, attack: 0.002 });
    }
    sfxNoiseBurst(ctx, out, { t: ct + 0.04, dur: 0.22, vol: 0.04 * v, type: 'highpass', f: 3200, f2: 1400, q: 0.7, attack: 0.01 });
    return 1500;
  }
  function sfxFanfareFull(ctx, out, t) { return sfxFanfare(ctx, out, t, false); }
  function sfxFanfareSoft(ctx, out, t) { return sfxFanfare(ctx, out, t, true); }
  /* 🎤 수상 소감 — 가벼운 3음 상승 차임 + 반짝임 */
  function sfxSpeech(ctx, out, t) {
    sfxBell(ctx, out, t, 783.99, 0.085, 0.24);
    sfxBell(ctx, out, t + 0.11, 1046.50, 0.09, 0.26);
    sfxBell(ctx, out, t + 0.22, 1318.51, 0.095, 0.42);
    sfxNoiseBurst(ctx, out, { t: t + 0.22, dur: 0.2, vol: 0.035, type: 'highpass', f: 3600, f2: 1800, q: 0.7, attack: 0.02 });
    return 900;
  }
  /* 🥁 두구두구 드럼롤 — 스크린 클릭 발표(빵파레 없음): 점점 빨라지고 커지는 북소리 + 마지막 두구둥 */
  function sfxDrumroll(ctx, out, t) {
    var times = [0, 0.17, 0.32, 0.46, 0.59, 0.71, 0.82, 0.92, 1.01, 1.09, 1.17, 1.24];
    for (var i = 0; i < times.length; i++) {
      var v = 0.05 + 0.05 * (i / (times.length - 1));
      var tt = t + times[i];
      sfxTone(ctx, out, { type: 'sine', f: 138 - i * 2, f2: 64, glide: 0.09, t: tt, dur: 0.09, vol: v, attack: 0.003 });
      sfxNoiseBurst(ctx, out, { t: tt, dur: 0.05, vol: v * 0.5, type: 'lowpass', f: 520 - i * 12, f2: 180, q: 0.8, attack: 0.002 });
    }
    var fe = t + 1.33;
    sfxTone(ctx, out, { type: 'sine', f: 122, f2: 46, glide: 0.22, t: fe, dur: 0.24, vol: 0.12, attack: 0.003 });
    sfxNoiseBurst(ctx, out, { t: fe, dur: 0.1, vol: 0.06, type: 'lowpass', f: 700, f2: 180, q: 0.8, attack: 0.002 });
    return 1900;
  }
  var SFX_BUILD = {
    throwFlower: sfxThrowFlower,
    throwTomato: sfxThrowTomato,
    react0: SFX_REACT_FNS[0], react1: SFX_REACT_FNS[1], react2: SFX_REACT_FNS[2], react3: SFX_REACT_FNS[3],
    react4: SFX_REACT_FNS[4], react5: SFX_REACT_FNS[5], react6: SFX_REACT_FNS[6], react7: SFX_REACT_FNS[7],
    give: sfxFanfareFull,      /* 🏆 상 건네기 / 수상 — 3음 상승 팡파레 + 차임 + 박수 */
    award: sfxFanfareFull,     /* (레거시) 옛 부문 발표 fx 수신용 */
    announce: sfxDrumroll,     /* 🥁 스크린 클릭 발표 — 두구두구두구… (빵파레 없음) */
    speech: sfxSpeech           /* (레거시) 옛 수상 소감 로그 연출 */
  };
  /* v2.2 — 🥁 두구두구 발표: 사용자가 제공한 실제 드럼롤 MP3(assets/drumroll.mp3 · 5.95초 · 141KB)
     · 🔊/🔇 SFX 토글(ON 일 때만)을 그대로 따름 · 재생 전 currentTime=0 리셋 · 볼륨 0.65
     · 재생 실패/차단(NotAllowedError·미지원·파일 오류) 시 콘솔 에러 0건으로 기존 합성 드럼롤 12타로 조용히 폴백 */
  var DRUM_VOLUME = 0.65;
  var drumAudio = { el: null, unavailable: false, pending: false, plays: 0, fallbacks: 0, blocked: 0, errors: 0, lastError: '' };
  function drumAudioEl() {
    if (drumAudio.el) return drumAudio.el;
    var a = dom.drumAudio || $('drumAudio');
    if (!a) { drumAudio.unavailable = true; return null; }
    drumAudio.el = a;
    try {
      a.volume = DRUM_VOLUME;
      a.addEventListener('error', function () {
        drumAudio.unavailable = true; drumAudio.errors++;
        drumAudio.lastError = 'media-error';
      });
    } catch (e) {}
    return a;
  }
  function drumAudioStop() {
    try {
      if (drumAudio.el) {
        if (!drumAudio.el.paused) drumAudio.el.pause();
        try { drumAudio.el.currentTime = 0; } catch (e0) {}   /* v2.4 — 정지 후 처음부터 다시 울리도록 리셋 */
      }
    } catch (e) {}
  }
  function drumAudioTryPlay() {
    if (drumAudio.unavailable) return false;
    var a = drumAudioEl();
    if (!a) return false;
    awardAudioStop();                      /* v2.4 — 수상 효과음이 울리는 중이면 먼저 정지(겹침 방지) */
    try { a.volume = DRUM_VOLUME; a.currentTime = 0; } catch (e0) { try { a.volume = DRUM_VOLUME; } catch (e0b) {} }
    var p;
    try { p = a.play(); } catch (e1) {
      drumAudio.unavailable = true; drumAudio.errors++;
      drumAudio.lastError = String((e1 && e1.message) || e1);
      return false;
    }
    if (p && typeof p.then === 'function') {
      drumAudio.pending = true;
      p.then(function () {
        drumAudio.pending = false; drumAudio.plays++; drumAudio.lastError = '';
      }).catch(function (err) {
        drumAudio.pending = false;
        var name = (err && err.name) || '';
        if (name === 'AbortError') return;              /* pause() 로 중단된 재생 시도 — 정상 */
        if (name === 'NotAllowedError') drumAudio.blocked++;
        else { drumAudio.unavailable = true; drumAudio.errors++; }
        drumAudio.lastError = name || String(err || '');
        drumAudio.fallbacks++;
        sfxPlaySynth('announce', true, false);          /* 합성 드럼롤로 조용히 폴백 (호출 카운트는 이미 1) */
      });
    } else {
      drumAudio.plays++;
    }
    return true;
  }
  /* 합성(Web Audio) 경로 — 원래 sfxPlay 본문. countIt=false 면 폴백 재생 시 calls 를 이중 계산하지 않음 */
  function sfxPlaySynth(kind, remote, countIt) {
    var fn = SFX_BUILD[kind];
    if (!fn) return sfxSkip();
    if (sfx.unavailable) return sfxSkip();
    var ctx = sfx.ctx;                     /* 컨텍스트는 첫 제스처(sfxUnlock)에서만 생성 — 여기서 새로 만들지 않음 */
    if (!ctx) return sfxSkip();
    var st = ctx.state;
    if (st !== 'running') {
      if (st !== 'suspended') return sfxSkip();
      var active = false;
      try { active = !!(navigator.userActivation && navigator.userActivation.isActive); } catch (e0) {}
      /* 잠긴 컨텍스트: 원격·비제스처 재생은 건너뛰고, 로컬 제스처면 resume 후 같은 타임라인에 예약 */
      if (remote || !active) return sfxSkip();
      if (ctx.resume) {
        try { var pr = ctx.resume(); if (pr && pr.catch) pr.catch(function () {}); } catch (e1) {}
      }
    }
    var now = sfxNowMs();
    if (sfx.voices >= SFX_MAX_VOICES) return sfxSkip();
    try {
      var t = ctx.currentTime + 0.012;
      var durMs = fn(ctx, sfx.master, t) || 600;
      sfx.lastAny = now; sfx.lastKind[kind] = now; sfx.lastPlayed = kind;
      if (countIt !== false) sfx.calls[kind] = (sfx.calls[kind] || 0) + 1;
      sfx.voices++;
      setTimeout(function () { sfx.voices = Math.max(0, sfx.voices - 1); }, durMs);
      return true;
    } catch (e) {
      sfx.errors++;
      try { sfx.lastError = String((e && e.message) || e); } catch (e2) {}
      return false;
    }
  }
  function sfxPlay(kind, opts) {
    opts = opts || {};
    var remote = !!opts.remote;
    sfx.attempts[kind] = (sfx.attempts[kind] || 0) + 1;
    var fn = SFX_BUILD[kind];
    if (!fn) return sfxSkip();
    if (!sfx.on) return sfxSkip();              /* 🔇 SFX 꺼짐 → 실제 드럼롤 MP3 도 재생 안 함 */
    var now = sfxNowMs();
    if (remote) {
      /* 동시 다발 원격 이벤트 쓰로틀 — 찢어짐 방지 */
      if (now - sfx.lastAny < SFX_REMOTE_GAP_MS) return sfxSkip();
      if (now - (sfx.lastKind[kind] || -1e9) < SFX_REMOTE_KIND_MS) return sfxSkip();
    }
    if (sfx.voices >= SFX_MAX_VOICES) return sfxSkip();
    /* v2.4 — 🏆 상 건네기(수상·수령) 효과음: 실제 수상 MP3 우선(실패/차단 시 아래에서 합성 팡파르로 폴백) */
    if ((kind === 'give' || kind === 'award') && awardAudioTryPlay(kind, remote)) {
      sfx.lastAny = now; sfx.lastKind[kind] = now; sfx.lastPlayed = kind;
      sfx.calls[kind] = (sfx.calls[kind] || 0) + 1;
      return true;
    }
    /* v2.2 — 🥁 두구두구 발표는 실제 드럼롤 MP3 우선(실패/차단 시 아래에서 합성 드럼롤로 폴백) */
    if (kind === 'announce' && drumAudioTryPlay()) {
      sfx.lastAny = now; sfx.lastKind[kind] = now; sfx.lastPlayed = kind;
      sfx.calls[kind] = (sfx.calls[kind] || 0) + 1;
      return true;
    }
    return sfxPlaySynth(kind, remote, true);
  }
  function updateSfxBtn() {
    if (!dom.sfxBtn) return;
    if (dom.sfxIcon) dom.sfxIcon.textContent = sfx.on ? '🔊' : '🔇';
    dom.sfxBtn.classList.toggle('sfx-off', !sfx.on);
    dom.sfxBtn.setAttribute('aria-pressed', sfx.on ? 'true' : 'false');
    dom.sfxBtn.setAttribute('data-sfx-on', sfx.on ? '1' : '0');
    dom.sfxBtn.setAttribute('aria-label', t('sfx.toggle'));
    dom.sfxBtn.title = sfx.on ? t('sfx.onTitle') : t('sfx.offTitle');
  }
  function setSfx(on, silent) {
    sfx.on = !!on;
    lsSet(LS.sfx, sfx.on);
    if (sfx.on) sfxUnlock();
    else { drumAudioStop(); awardAudioStop(); }   /* v2.2 — 🔇 로 끄면 재생 중인 드럼롤·수상 MP3 도 즉시 정지 */
    if (sfx.master) {
      try { sfx.master.gain.value = sfx.on ? SFX_MASTER_GAIN : 0; } catch (e) {}
    }
    updateSfxBtn();
    if (!silent) showToast(sfx.on ? t('toast.sfxOn') : t('toast.sfxOff'), 1600);
  }
  function toggleSfx() { setSfx(!sfx.on); return sfx.on; }
  function drumAudioState() {
    var a = drumAudio.el || drumAudioEl() || null;
    return {
      unavailable: drumAudio.unavailable, pending: drumAudio.pending, plays: drumAudio.plays,
      fallbacks: drumAudio.fallbacks, blocked: drumAudio.blocked, errors: drumAudio.errors, lastError: drumAudio.lastError,
      volume: a ? Math.round(a.volume * 100) / 100 : null,
      src: a ? (a.getAttribute('src') || '') : '',
      currentSrc: a ? (a.currentSrc || '') : '',
      paused: a ? !!a.paused : null,
      currentTime: a ? Math.round(a.currentTime * 1000) / 1000 : 0,
      duration: (a && isFinite(a.duration)) ? Math.round(a.duration * 1000) / 1000 : null
    };
  }
  /* v2.4 — 🏆 상 수령(상 건네기·수상) 효과음: 사용자가 제공한 실제 효과음 MP3(assets/award.mp3 · 4.164초 · 113KB)
     · 🔊/🔇 SFX 토글(awards_v1_sfx) ON 일 때만 · 재생 전 currentTime=0 리셋 · 볼륨 0.70
     · 두구두구 드럼롤이 아직 울리는 중이면 먼저 정지(pause + currentTime=0) 후 깔끔하게 재생
     · 재생 실패/차단(NotAllowedError·미지원·파일 오류) 시 콘솔 에러 0건으로 기존 합성 팡파르로 조용히 폴백 */
  var AWARD_VOLUME = 0.7;
  var awardAudio = { el: null, unavailable: false, pending: false, plays: 0, fallbacks: 0, blocked: 0, errors: 0, lastError: '' };
  function awardAudioEl() {
    if (awardAudio.el) return awardAudio.el;
    if (awardAudio.unavailable) return null;
    var a = dom.awardAudio || $('awardAudio');
    if (!a) { awardAudio.unavailable = true; return null; }
    awardAudio.el = a;
    try {
      a.volume = AWARD_VOLUME;
      a.addEventListener('error', function () {
        awardAudio.unavailable = true; awardAudio.errors++;
        awardAudio.lastError = 'media-error';
      });
    } catch (e) {}
    return a;
  }
  function awardAudioStop() {
    try {
      if (awardAudio.el) {
        if (!awardAudio.el.paused) awardAudio.el.pause();
        try { awardAudio.el.currentTime = 0; } catch (e0) {}
      }
    } catch (e) {}
  }
  function awardAudioTryPlay(kind, remote) {
    if (awardAudio.unavailable) return false;
    var a = awardAudioEl();
    if (!a) return false;
    drumAudioStop();                       /* v2.4 — 두구두구 드럼롤이 아직 재생 중이면 먼저 정지(pause + currentTime=0) */
    try { a.volume = AWARD_VOLUME; a.currentTime = 0; } catch (e0) { try { a.volume = AWARD_VOLUME; } catch (e0b) {} }
    var p;
    try { p = a.play(); } catch (e1) {
      awardAudio.unavailable = true; awardAudio.errors++;
      awardAudio.lastError = String((e1 && e1.message) || e1);
      return false;
    }
    if (p && typeof p.then === 'function') {
      awardAudio.pending = true;
      p.then(function () {
        awardAudio.pending = false; awardAudio.plays++; awardAudio.lastError = '';
      }).catch(function (err) {
        awardAudio.pending = false;
        var name = (err && err.name) || '';
        if (name === 'AbortError') return;              /* pause()/재시작으로 중단된 재생 시도 — 정상 */
        if (name === 'NotAllowedError') awardAudio.blocked++;
        else { awardAudio.unavailable = true; awardAudio.errors++; }
        awardAudio.lastError = name || String(err || '');
        awardAudio.fallbacks++;
        sfxPlaySynth(kind, remote, false);              /* 합성 팡파르로 조용히 폴백 (호출 카운트는 이미 1) */
      });
    } else {
      awardAudio.plays++;
    }
    return true;
  }
  function awardAudioState() {
    var a = awardAudio.el || awardAudioEl() || null;
    return {
      unavailable: awardAudio.unavailable, pending: awardAudio.pending, plays: awardAudio.plays,
      fallbacks: awardAudio.fallbacks, blocked: awardAudio.blocked, errors: awardAudio.errors, lastError: awardAudio.lastError,
      volume: a ? Math.round(a.volume * 100) / 100 : null,
      src: a ? (a.getAttribute('src') || '') : '',
      currentSrc: a ? (a.currentSrc || '') : '',
      paused: a ? !!a.paused : null,
      currentTime: a ? Math.round(a.currentTime * 1000) / 1000 : 0,
      duration: (a && isFinite(a.duration)) ? Math.round(a.duration * 1000) / 1000 : null
    };
  }
  function sfxState() {
    var calls = {}, attempts = {};
    Object.keys(sfx.calls).forEach(function (k) { calls[k] = sfx.calls[k]; });
    Object.keys(sfx.attempts).forEach(function (k) { attempts[k] = sfx.attempts[k]; });
    return {
      on: sfx.on, unlocked: sfx.unlocked, unavailable: sfx.unavailable,
      ctxState: sfx.ctx ? sfx.ctx.state : 'none',
      drum: drumAudioState(),
      award: awardAudioState(),
      voices: sfx.voices, calls: calls, attempts: attempts,
      skipped: sfx.skipped, errors: sfx.errors, lastError: sfx.lastError, lastPlayed: sfx.lastPlayed,
      masterGain: sfx.master ? sfx.master.gain.value : null,
      build: Object.keys(SFX_BUILD)
    };
  }

  function defaultMeta() {
    return {
      title: '2026 연말시상식',
      subtitle: '올해도 함께해 줘서 고마워요',
      date: '2026.12.29',
      screenLine: '',
      screenMode: 'main',
      screenSeq: 0,
      currentAward: 0,
      awards: [
        { id: 'a1', name: '올해의 주인공 상', winner: '우리 모두', comment: '함께라서 빛났던 한 해였어요!', candidates: [] },
        { id: 'a2', name: '최고의 순간 상', winner: '무대 위의 그 순간', comment: '심장이 두근거렸던 최고의 순간', candidates: [] },
        { id: 'a3', name: '따뜻한 한마디 상', winner: '다정한 관객', comment: '한마디가 오래 남는 따뜻함', candidates: [] },
        { id: 'a4', name: '베스트 드레서 상', winner: '반짝이는 그대', comment: '오늘 밤 가장 눈부신 스타일', candidates: [] }
      ],
      gift: { title: '웰컴 기프트', message: '함께해 주셔서 진심으로 고마워요! 오늘 밤을 즐겨 주세요 ♡', allowGiftDownload: false, image: '' },
      screen: { kind: 'title', youtubeUrl: '', youtubeId: '', gsheetUrl: '', discordUrl: '', slides: [], slideIndex: 0 },
      mcUids: [],
      result: null,
      announce: null,
      cursor: -1
    };
  }
  /* v2.1 — 후보 입력(쉼표·줄바꿈 구분 · 배열도 허용) 정리: 최대 12명 × 40자, 공백·중복 제거 */
  function parseCandidates(input) {
    var out = [];
    function push(x) {
      var s = String(x == null ? '' : x).trim().replace(/\s+/g, ' ').slice(0, 40);
      if (!s || out.length >= 12) return;
      if (out.indexOf(s) >= 0) return;
      out.push(s);
    }
    if (Array.isArray(input)) input.forEach(push);
    else if (typeof input === 'string') input.split(/[,\n\uFF0C\u3001]+/).forEach(push);
    return out;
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
          comment: String(a.comment || '').slice(0, 120),
          candidates: parseCandidates(a.candidates)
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
      screenMode: 'main',
      screenSeq: Math.max(0, Math.round(Number(raw.screenSeq) || 0)),   /* v2.4 — 화면 전환 단조 증가 순서 번호 */
      currentAward: typeof raw.currentAward === 'number' ? raw.currentAward : 0,
      awards: awards,
      gift: {
        title: String(g.title == null ? def.gift.title : g.title).slice(0, 60),
        message: String(g.message == null ? def.gift.message : g.message).slice(0, 240),
        allowGiftDownload: !!g.allowGiftDownload,
        image: typeof g.image === 'string' && (g.image.indexOf('data:image/') === 0 || g.image.indexOf('assetref:') === 0) ? g.image : ''
      },
      screen: normScreen(raw.screen),
      mcUids: [],
      result: null,
      announce: null,
      cursor: -1
    };
    /* v2.1 — 두구두구 발표 상태 + 목록 순서 커서 (위에서부터 순서대로) */
    if (raw.announce && typeof raw.announce === 'object') {
      var anName = String(raw.announce.name || '').slice(0, 60);
      var anCands = parseCandidates(raw.announce.candidates);
      if (anName || anCands.length) {
        out.announce = {
          index: 0, name: anName, candidates: anCands,
          ts: Math.max(0, Math.round(Number(raw.announce.ts) || 0))
        };
      }
    }
    var curIn = Number(raw.cursor);
    out.cursor = (isFinite(curIn) && curIn >= 0) ? Math.round(curIn) : -1;
    /* v2.1 — 다음 수여/발표·기본 스크린 전까지 스크린에 고정되는 마지막 수상 결과 */
    if (raw.result && typeof raw.result === 'object') {
      var rAward = String(raw.result.award || '').slice(0, 60);
      var rWinner = String(raw.result.winner || '').slice(0, 200);   /* v2.7 — 공동수상 합성 이름(여러 명) 보존 */
      var rWinners = [];
      if (Array.isArray(raw.result.winners)) {
        raw.result.winners.forEach(function (w) {
          w = String(w == null ? '' : w).trim().slice(0, 40);
          if (w && rWinners.length < 12) rWinners.push(w);
        });
      }
      if (rAward || rWinner) {
        out.result = {
          kind: raw.result.kind === 'award' ? 'award' : 'give',
          award: rAward, winner: rWinner, winners: rWinners,
          message: String(raw.result.message || '').slice(0, 120),
          ts: Math.max(0, Math.round(Number(raw.result.ts) || 0))
        };
      }
    }
    if (Array.isArray(raw.mcUids)) {
      raw.mcUids.forEach(function (u) {
        u = String(u == null ? '' : u).slice(0, 64);
        if (u && out.mcUids.indexOf(u) < 0 && out.mcUids.length < 20) out.mcUids.push(u);
      });
    }
    if (!out.awards.length) out.currentAward = 0;
    else out.currentAward = clamp(Math.round(Number(out.currentAward) || 0), 0, out.awards.length - 1);
    if (out.announce) out.announce.index = clamp(Math.round(Number(raw.announce.index) || 0), 0, Math.max(0, out.awards.length - 1));
    if (out.cursor >= out.awards.length) out.cursor = out.awards.length ? out.awards.length - 1 : -1;
    /* v2.2 — 화면 모드: 'main' = 행사 정보 메인 화면 / 'award' = 부문 발표·수상 결과가 화면에 떠 있는 상태
       (meta.result · meta.announce 와 함께 keys.meta 로 전원·늦은 접속자에게 동기화됨) */
    out.screenMode = (out.result || out.announce) ? 'award' : (raw.screenMode === 'award' ? 'award' : 'main');
    return out;
  }

  /* ── v2.0 무대 스크린 설정 정규화 · 파싱 도우미 ── */
  function normScreen(raw) {
    raw = (raw && typeof raw === 'object') ? raw : {};
    var slides = [];
    if (Array.isArray(raw.slides)) {
      raw.slides.forEach(function (sv) {
        if (slides.length >= SLIDE_MAX) return;
        if (typeof sv === 'string' && (sv.indexOf('data:image/') === 0 || sv.indexOf('assetref:') === 0)) slides.push(sv);
      });
    }
    var kind = SCREEN_KINDS.indexOf(raw.kind) >= 0 ? raw.kind : 'title';
    var yUrl = String(raw.youtubeUrl || '').slice(0, 300);
    var yId = String(raw.youtubeId || '').slice(0, 32) || parseYouTubeId(yUrl);
    var gs = String(raw.gsheetUrl || '').slice(0, 400);
    if (gs) {
      var gsNorm = parseGSheetEmbed(gs);
      if (gsNorm) gs = gsNorm;
    }
    var dc = String(raw.discordUrl || '').slice(0, 300);
    if (dc) { var dcNorm = parseDiscordUrl(dc); if (dcNorm) dc = dcNorm; }
    var idx = Math.round(Number(raw.slideIndex) || 0);
    if (!slides.length) idx = 0; else idx = clamp(idx, 0, slides.length - 1);
    return { kind: kind, youtubeUrl: yUrl, youtubeId: yId, gsheetUrl: gs, discordUrl: dc, slides: slides, slideIndex: idx };
  }
  function parseYouTubeId(url) {
    url = String(url == null ? '' : url).trim();
    if (!url) return '';
    if (/^[A-Za-z0-9_-]{11}$/.test(url)) return url;
    var m = /(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?(?:.*&)?v=|shorts\/|live\/|v\/|embed%2F)|youtu\.be\/)([A-Za-z0-9_-]{11})/.exec(url);
    if (m) return m[1];
    m = /[?&]v=([A-Za-z0-9_-]{11})/.exec(url);
    if (m) return m[1];
    return '';
  }
  function parseGSheetEmbed(url) {
    url = String(url == null ? '' : url).trim();
    if (!url) return '';
    if (/^https:\/\/docs\.google\.com\/presentation\/d\/[A-Za-z0-9_-]+\/embed/.test(url)) return url.slice(0, 400);
    var m = /https?:\/\/docs\.google\.com\/presentation\/d\/([A-Za-z0-9_-]+)/.exec(url);
    if (!m) return '';
    return 'https://docs.google.com/presentation/d/' + m[1] + '/embed?start=false&loop=false&delayms=3000';
  }
  function parseDiscordUrl(url) {
    url = String(url == null ? '' : url).trim();
    if (!/^https?:\/\//i.test(url)) return '';
    if (!/^https?:\/\/(?:www\.|ptb\.|canary\.)?(?:discord\.gg|discord(?:app)?\.com)\//i.test(url)) return '';
    return url.slice(0, 300);
  }
  function screenCfg() { return (meta && meta.screen) ? meta.screen : { kind: 'title', slides: [], slideIndex: 0 }; }
  function screenKind() { var s = screenCfg(); return SCREEN_KINDS.indexOf(s.kind) >= 0 ? s.kind : 'title'; }
  function currentSlideIndex() {
    var s = screenCfg(), n = (s.slides || []).length;
    if (!n) return 0;
    return clamp(Math.round(Number(s.slideIndex) || 0), 0, n - 1);
  }
  function slideImage(src) {
    if (!src) return null;
    var k = src.length + ':' + src.slice(0, 40) + src.slice(-40);
    var img = slideImgCache[k];
    if (!img) {
      img = new Image();
      img.src = src;
      slideImgCache[k] = img;
    }
    return (img.complete && img.naturalWidth) ? img : null;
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
  /* v2.2 — 행사 정보 메인 화면 내용 (⚙️ 관리 → 행사 정보의 제목·부제·날짜·현재 무대 스크린 문구만) */
  function mainScreenInfo() {
    return {
      title: String((meta && meta.title) || ''),
      subtitle: String((meta && meta.subtitle) || ''),
      date: String((meta && meta.date) || ''),
      line: String((meta && meta.screenLine) || ''),
      mode: (meta && meta.screenMode) || 'main'
    };
  }
  /* 상단 HUD 두 번째 줄: 수상/발표 중엔 그 부문, 메인 화면일 땐 행사 부제(없으면 스크린 문구·제목) */
  function hudNowText() {
    if (meta.result) return '🏆 ' + (meta.result.award || '');
    if (meta.announce) return '🥁 ' + (meta.announce.name || '');
    if ((meta.screenMode || 'main') === 'main') return '🏆 ' + (meta.subtitle || meta.screenLine || meta.title || t('screen.main'));
    return '🏆 ' + currentAwardName();
  }

  /* ── localStorage 불러오기 / 저장 ── */
  function loadState() {
    /* v2.3 — 테마는 기본(로열 골드) 단일 고정: 예전 저장값(awards_v1_theme)에 무엇이 들어 있어도 무시 */
    themeId = DEFAULT_THEME;
    pal = PALETTES[DEFAULT_THEME];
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
    sfx.on = lsGet(LS.sfx, true) !== false;
    if (rawSfxIsOff()) sfx.on = false;
    bgmBuiltin.on = lsGet(LS.bgm, true) !== false;
    if (bgmRawIsOff()) bgmBuiltin.on = false;
    /* 기프트 이미지·슬라이드가 localStorage 용량 때문에 비어 있으면 IndexedDB 백업에서 복원 시도 */
    if (meta.gift.image === '') {
      idbGet('gift_image').then(function (v) {
        if (typeof v === 'string' && v.indexOf('data:image/') === 0 && meta.gift.image === '') {
          meta.gift.image = v;
          updateAllMetaUI();
        }
      }).catch(function () {});
    }
    if (meta.screen && (!meta.screen.slides || !meta.screen.slides.length)) {
      idbGet('slides').then(function (arr) {
        if (Array.isArray(arr) && arr.length && meta.screen && !meta.screen.slides.length) {
          meta.screen.slides = arr.filter(function (s) { return typeof s === 'string' && s.indexOf('data:image/') === 0; }).slice(0, SLIDE_MAX);
          updateAllMetaUI();
          if (stageViewOpen) refreshStageView();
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
      if (copy) {
        copy.gift.image = '';
        if (copy.screen && Array.isArray(copy.screen.slides)) copy.screen.slides = [];
        lsSet(LS.meta, copy);
      }
    }
    if (meta && meta.gift && typeof meta.gift.image === 'string') {
      idbSet('gift_image', meta.gift.image).catch(function () {});
    }
    if (meta && meta.screen && Array.isArray(meta.screen.slides)) {
      var localSlides = meta.screen.slides.filter(function (s) { return typeof s === 'string' && s.indexOf('data:image/') === 0; });
      idbSet('slides', localSlides).catch(function () {});
    }
  }
  /* v2.4 — 화면 전환 순서 번호(screenSeq, 단조 증가)
     · 부사회자(지정 MC)가 스크린을 넘기면 로컬에서 먼저 넘기고(낙관적) fx 로 방장에게 알린다.
     · 방장이 keys.meta 로 되돌려 보내는 스냅샷 중 '이미 지나간 전환(더 낮은 screenSeq)'이
       늦게 도착해 화면을 이전 부문으로 되돌리는 깜빡임을 막는 기준.
     · 스크린이 바뀌는 모든 전환(announce · give · resetScreen)이 이 번호를 올린다. */
  function bumpScreenSeq() {
    meta.screenSeq = (Number(meta.screenSeq) || 0) + 1;
    return meta.screenSeq;
  }
  function adoptScreenSeq(seq) {
    var n = Number(seq);
    if (!isFinite(n) || n <= 0) return;
    if (Math.round(n) > (Number(meta.screenSeq) || 0)) meta.screenSeq = Math.round(n);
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
  function spawnConfetti(x, y, count, gold) {
    var cols = gold ? GOLD_CONFETTI : pal.confetti;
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
    var now = Date.now();
    if (podiumSpeech && now > podiumSpeech.until) podiumSpeech = null;
    if (screenFlash && now > screenFlash.until) screenFlash = null;
    Object.keys(trophies).forEach(function (u) { if (trophies[u] && now > trophies[u].until) delete trophies[u]; });
    Object.keys(speechFx).forEach(function (u) { if (speechFx[u] && now > speechFx[u].until) delete speechFx[u]; });
    /* 던지기 포물선 · 터짐 연출 갱신 */
    for (var a = projectiles.length - 1; a >= 0; a--) {
      var pr = projectiles[a];
      if (now - pr.t0 >= pr.dur) {
        bursts.push({ x: pr.x1, y: pr.y1, item: pr.item, t0: now, dur: 560, seed: (Math.floor(pr.x1) + Math.floor(pr.y0)) % 97 });
        projectiles.splice(a, 1);
      }
    }
    for (var b = bursts.length - 1; b >= 0; b--) {
      if (now - bursts[b].t0 >= bursts[b].dur) bursts.splice(b, 1);
    }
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
      screenFlash = { kind: 'award', award: a.name || '', winner: a.winner || '', message: a.comment || '', until: Date.now() + 8000 };
    }
    /* v2.1 — 수상 발표 팡파르 (원격 수신도 함께 · 쓰로틀 적용) */
    sfxPlay('award', { remote: !!remote });
    if (remote && a) showToast(t('toast.awardRemote', { name: a.name || '' }), 3200);
  }
  /* v2.1 — 수상 소감 전용 팝업/버튼은 제거됐습니다. (하단 채팅 입력창이 바로 말풍선·채팅을 보냅니다)
     원격 호스트가 보낸 과거 kind:'speech' 로그가 들어오는 경우를 위해 연출(playSpeechFx)만 유지 */
  function playSpeechFx(entry, remote) {
    var now = Date.now();
    var uid = entry.uid || 'local';
    speechFx[uid] = { text: entry.text, nick: entry.nick || '', until: now + 7500 };
    podiumSpeech = { text: '🏆 ' + (entry.nick || '') + ' — ' + entry.text, until: now + 7500 };
    spawnConfetti(480, 250, 110);
    spawnConfetti(390, 330, 30);
    spawnConfetti(570, 330, 30);
    spotlightBoost = 2.9;
    sfxPlay('speech', { remote: !!remote });
    if (remote) showToast(t('toast.speechRemote', { name: entry.nick || '' }), 3000);
  }
  /* v2.1 — 무대 스크린 클릭/발표: 목록 위에서부터 순서대로 '두구두구' 공개 (빵파레 X · 수상자 아직 안 뜸) */
  function announceAward(idx) {
    if (!meta.awards.length) { showToast(t('toast.noAwards')); return false; }
    if (!amIMc()) { showToast(t('screen.onlyMc')); return false; }
    idx = ((Math.round(Number(idx) || 0) % meta.awards.length) + meta.awards.length) % meta.awards.length;
    var a = meta.awards[idx];
    var now = Date.now();
    var fx = {
      id: 'fx-' + now + '-' + uidShort(), kind: 'announce', awardIndex: idx,
      name: a.name || '', candidates: (a.candidates || []).slice(0, 12), ts: now
    };
    fx.seq = bumpScreenSeq();                /* v2.4 — 화면 전환 순서 번호 (낙관적 전환 보호) */
    meta.currentAward = idx;
    meta.cursor = idx;
    meta.screenMode = 'award';               /* v2.2 — 화면 모드: 부문 발표 중 (행사 정보 메인 화면에서 벗어남) */
    meta.result = null;                      /* 이전 수상 결과 고정은 새 발표로 교체 */
    meta.announce = { index: idx, name: fx.name, candidates: fx.candidates.slice(), ts: now };
    commitMeta();
    applyAnnounceFx(fx, false);
    pushMyFx(fx);
    return true;
  }
  function announceNextAward() {
    if (!meta.awards.length) { showToast(t('toast.noAwards')); return false; }
    if (!amIMc()) { showToast(t('screen.onlyMc')); return false; }
    var n = meta.awards.length;
    var cur = (typeof meta.cursor === 'number' && meta.cursor >= 0) ? meta.cursor : -1;
    return announceAward((cur + 1) % n);
  }
  /* 두구두구 발표 연출 (로컬·원격 공용): 스크린 공개 상태 + 드럼롤 + 토스트. 수상자 이름은 아직 표시하지 않음 */
  function applyAnnounceFx(fx, remote) {
    var now = Date.now();
    var idx = clamp(Number(fx.awardIndex) || 0, 0, Math.max(0, meta.awards.length - 1));
    var name = fx.name != null ? String(fx.name) : ((meta.awards[idx] && meta.awards[idx].name) || '');
    var cands = Array.isArray(fx.candidates) ? parseCandidates(fx.candidates) : parseCandidates((meta.awards[idx] && meta.awards[idx].candidates) || []);
    /* v2.4 — 원격(부사회자 MC의 클릭) 발표: 전환 순서 번호를 따라가고, announce.ts 는 보낸 사람의 ts 를 유지
       (방장이 keys.meta 로 되돌릴 때 같은 내용이면 불필요한 덮어쓰기가 생기지 않게) */
    var ind = now;
    if (remote) {
      adoptScreenSeq(fx.seq);
      if (Number(fx.ts) > 0) ind = Number(fx.ts);
    }
    meta.currentAward = idx;
    meta.cursor = idx;
    meta.screenMode = 'award';               /* v2.2 — 부문 발표 화면 */
    meta.result = null;
    screenFlash = null;                      /* 두구두구 발표는 남아 있는 수상 플래시를 즉시 대체 */
    meta.announce = { index: idx, name: name, candidates: cands.slice(0, 12), ts: ind };
    persistMeta();
    updateAllMetaUI();
    if (stageViewOpen) refreshStageView();
    /* 방장이 지정 MC 의 발표를 받으면 keys.meta 로 전원·새 접속자에게 동기화 */
    if (remote && isHostOnline() && onlineStatus.joined) commitMeta({ silentAdmin: true });
    podiumSpeech = { text: '🥁 ' + name + ' …', until: now + 5000 };
    spotlightBoost = Math.max(spotlightBoost, 1.6);
    sfxPlay('announce', { remote: !!remote });
    showToast(remote ? t('toast.announceRemote', { name: name }) : t('toast.announce', { name: name }), 3000);
  }

  /* ══════════════════════════════════════════════════════════════════════
     v2.0 — MC · 채팅 · 감정표현 · 던지기 · 상 건네기 · 무대 보기
     ══════════════════════════════════════════════════════════════════════ */
  function myUid() { return (onlineStatus && onlineStatus.joined && onlineStatus.uid) ? onlineStatus.uid : ''; }
  function isHostOnline() {
    if (!onlineStatus.joined) return true;      /* 로컬(혼자) 모드 = 주최자 겸 MC */
    return !!(onlineStatus.owner && onlineStatus.uid && onlineStatus.owner === onlineStatus.uid);
  }
  function isMcUid(uid) {
    if (!uid) return false;
    if (onlineStatus.owner && uid === onlineStatus.owner) return true;
    var mc = (meta && meta.mcUids) || [];
    return mc.indexOf(uid) >= 0;
  }
  function amIMc() {
    if (!onlineStatus.joined) return true;
    if (isHostOnline()) return true;
    var mc = (meta && meta.mcUids) || [];
    return !!onlineStatus.uid && mc.indexOf(onlineStatus.uid) >= 0;
  }
  /* v2.1 — 닉네임 가드: 빈값·기본값(손님/게스트/GUEST)은 유효 닉네임을 덮어쓰지 못한다 */
  function isValidNick(n) {
    var s = String(n == null ? '' : n).trim();
    if (!s) return false;
    if (s === '손님' || s === '게스트' || s.toLowerCase() === 'guest') return false;
    return true;
  }
  function rememberNick(uid, nick) {
    if (!uid) return '';
    if (isValidNick(nick)) { nickCache[uid] = String(nick).trim().slice(0, 16); return nickCache[uid]; }
    return nickCache[uid] || '';
  }
  function nickOfUid(uid) {
    if (!uid) return '';
    if (uid === myUid() || uid === 'local') return isValidNick(profile.nickname) ? profile.nickname : (nickCache[uid] || '');
    for (var i = 0; i < peers.length; i++) {
      if (peers[i].uid === uid) { var n = rememberNick(uid, peers[i].nick); if (n) return n; }
    }
    return nickCache[uid] || '';
  }
  function updateMcUi() {
    var mc = amIMc();
    if (dom.giveBtn) dom.giveBtn.classList.toggle('hidden', !mc);
    if (dom.svGiveBtn) dom.svGiveBtn.classList.toggle('hidden', !mc);
    if (dom.svResetBtn) dom.svResetBtn.classList.toggle('hidden', !mc);
    if (dom.svCtlBtn) dom.svCtlBtn.classList.toggle('hidden', !mc);
  }
  /* ── v2.1 — 🎛️ 스크린 조작 간편 패널 (방장·지정 MC 전용): 부문 버튼 한 번으로 두구두구 공개 / 첫 메인화면 / 상 건네기 ── */
  function openScreenCtlModal() {
    if (!amIMc()) { showToast(t('give.noPerm')); return false; }
    openModal('screenCtl');
    return true;
  }
  function renderScreenCtlModal() {
    var html = modalHeader('🎛️ ' + esc(t('screenCtl.title')));
    html += '<div class="modal-body"><p class="modal-sub">' + esc(t('screenCtl.sub')) + '</p>';
    var nowTxt = meta.announce ? ('🥁 ' + (meta.announce.name || '')) : (meta.result ? ('🏆 ' + (meta.result.award || '') + ' — ' + (meta.result.winner || '')) : ('🏠 ' + t('screen.main') + (meta.title ? ' · ' + meta.title : '')));
    html += '<p class="admin-note" id="ctlNow">' + esc(t('screenCtl.now')) + ': <b style="color:var(--gold-l)">' + esc(nowTxt) + '</b></p>';
    html += '<div class="ctl-grid" id="ctlAwardList">';
    if (!meta.awards.length) html += '<div class="award-empty">' + esc(t('admin.awards.empty')) + '</div>';
    meta.awards.forEach(function (a, idx) {
      var cur = meta.announce && meta.announce.index === idx;
      html += '<button type="button" class="btn sm' + (cur ? ' primary' : ' ghost') + ' ctl-award" data-ctl-award="' + idx + '"><span class="ctl-num">' + (idx + 1) + '</span>🥁 ' + esc(a.name || ('부문 ' + (idx + 1))) + '</button>';
    });
    html += '</div>';
    html += '<div class="ctl-actions">';
    html += '<button type="button" class="btn sm ghost" id="ctlResetBtn">🔄 ' + esc(t('screenCtl.reset')) + '</button>';
    html += '<button type="button" class="btn sm primary" id="ctlGiveBtn">🏆 ' + esc(t('screenCtl.give')) + '</button>';
    html += '</div>';
    html += '<p class="admin-note">' + esc(t('screenCtl.note')) + '</p></div>';
    html += '<div class="modal-foot"><button type="button" class="btn ghost" id="ctlCloseBtn">' + esc(t('common.close')) + '</button></div>';
    dom.modalPanel.innerHTML = html;
    bindModalClose();
    dom.modalPanel.querySelectorAll('[data-ctl-award]').forEach(function (b) {
      b.addEventListener('click', function () {
        var idx = Number(b.getAttribute('data-ctl-award')) || 0;
        closeModal();                 /* 스크린이 보이도록 닫고 바로 두구두구 공개 */
        announceAward(idx);
      });
    });
    var rb = $('ctlResetBtn');
    if (rb) rb.addEventListener('click', function () { closeModal(); resetScreen(); });
    var gb = $('ctlGiveBtn');
    if (gb) gb.addEventListener('click', function () { openGiveAwardModal(); });
    var cb = $('ctlCloseBtn');
    if (cb) cb.addEventListener('click', closeModal);
  }
  /* ── v2.1 — 스크린 수상 결과 고정 · 🔄 기본 스크린 (방장·MC 전용) ── */
  function setScreenResultLocal(kind, award, winner, message, winners) {
    meta.screenMode = 'award';               /* v2.2 — 수상 결과 고정 화면 */
    var wlist = [];
    if (Array.isArray(winners)) {
      winners.slice(0, 12).forEach(function (w) {
        w = String(w == null ? '' : w).trim().slice(0, 40);
        if (w) wlist.push(w);
      });
    }
    meta.result = {
      kind: kind === 'award' ? 'award' : 'give',
      award: String(award || '').slice(0, 60),
      winner: String(winner || '').slice(0, 200),   /* v2.7 — 공동수상 합성 이름 보존 */
      winners: wlist,                               /* v2.7 — 공동수상자 이름 배열(2명 이상 = 공동수상) */
      message: String(message || '').slice(0, 120),
      ts: Date.now()
    };
    meta.announce = null;                    /* 상 건네기 결과가 두구두구 발표 화면을 대체 */
  }
  /* seq 를 넘기면 그 번호를 그대로 따른다(원격 fx 를 받은 경우 — 방장이 또 +1 해서
     부사회자 다음 클릭 번호와 겹치는 일 방지). 안 넘기면 새 전환으로 보고 +1. */
  function applyScreenResetLocal(seq) {
    if (seq != null) adoptScreenSeq(seq); else bumpScreenSeq();   /* v2.4 — 기본 스크린 복귀도 화면 전환 */
    meta.screenMode = 'main';                /* v2.2 — 🔄 기본 스크린 = 행사 정보 메인 화면으로 복귀 */
    meta.result = null;
    meta.announce = null;
    meta.cursor = -1;                        /* 다음 스크린 클릭은 다시 목록 맨 위부터 */
    screenFlash = null;
    podiumSpeech = null;                     /* 수상 결과 말풍선·스포트라이트 강조도 함께 해제 */
    spotlightBoost = 0;
    if (meta.screen) meta.screen.kind = 'title';
    persistMeta();
    updateAllMetaUI();
    if (stageViewOpen) refreshStageView();
  }
  /* 🔄 기본 스크린 — 방장·지정 MC 전용. 수상 결과 고정을 해제하고 기본 타이틀 화면으로 되돌린다 */
  function resetScreen(opts) {
    if (!amIMc()) { showToast(t('give.noPerm')); return false; }
    opts = opts || {};
    var seq = bumpScreenSeq();               /* v2.4 — 화면 전환 순서 번호 +1 (로컬·원격 공통 기준) */
    applyScreenResetLocal(seq);
    if (isHostOnline()) {
      commitMeta({ silentAdmin: true });              /* 방장: keys.meta 갱신 → 전원 동기화 */
    }
    /* 방장·지정 MC 모두 fx 로 알림: 접속자들의 남은 수상 플래시·배너도 즉시 지운다 */
    if (window.AwardsOnline && window.AwardsOnline.isConnected && window.AwardsOnline.isConnected()) {
      pushMyFx({ id: 'fx-' + Date.now() + '-' + uidShort(), kind: 'resetScreen', seq: seq, ts: Date.now() });
    }
    if (!opts.silent) showToast(t('screen.resetDone'), 2200);
    return true;
  }
  function pushMyFx(fx) {
    if (!fx || !fx.id) return;
    appliedFxIds[fx.id] = true;
    if (window.AwardsOnline && window.AwardsOnline.isConnected && window.AwardsOnline.isConnected() && window.AwardsOnline.triggerFx) {
      window.AwardsOnline.triggerFx(fx);
    }
  }
  /* ── 채팅 · 수상 소감 · 축하 공지 로그 ── */
  function myChatIdentity() {
    var mu = myUid();
    return {
      uid: mu || 'local',
      nick: (isValidNick(profile.nickname) ? profile.nickname : (nickCache[mu || 'local'] || t('ticket.guest'))).slice(0, 16),
      avatar: profile.avatar || 'nekonin001'
    };
  }
  /* v2.6 — 50개 창 밖으로 밀려난 메시지 id 를 FIFO(최대 CHAT_EVICT_MAX개)로 기억해 절대 되살아나지 않게 한다 */
  function markChatEvicted(id) {
    if (!id || chatEvictedIds[id]) return;
    chatEvictedIds[id] = true;
    chatEvictedQueue.push(id);
    delete chatRepairTries[id];
    delete chatRepairCaps[id];
    while (chatEvictedQueue.length > CHAT_EVICT_MAX) {
      var oldId = chatEvictedQueue.shift();
      if (oldId) delete chatEvictedIds[oldId];
    }
  }
  /* 50개 창이 꽉 찬 상태(로컬 50개 또는 원격 50개)면 재전송을 메시지당 2회로 제한하고,
     아직 여유가 있으면 합집합 수렴을 위해 회차 여유(최대 12회)를 준다. */
  function chatWindowFull() { return chatLog.length >= CHAT_MAX || chatLastRemoteCount >= CHAT_MAX; }
  /* 메시지별 재전송 상한 — 한 번이라도 '창이 찬 상태'에서 재전송한 메시지는 2회로 고정한다.
     (창 길이가 잠깐 줄었다고 상한이 다시 늘어나 재전송 핑퐁이 되살아나지 않게) */
  function chatRepairTryLimitFor(id, full) {
    var cur = full ? CHAT_REPAIR_MAX_TRIES : CHAT_REPAIR_OPEN_TRIES;
    if (id) {
      var prev = chatRepairCaps[id];
      if (prev == null || cur < prev) { chatRepairCaps[id] = cur; return cur; }
      return prev;
    }
    return cur;
  }
  function chatRepairTryLimit(id) { return chatRepairTryLimitFor(id, chatWindowFull()); }
  function resetChatRepairState() {
    chatEvictedIds = {};
    chatEvictedQueue = [];
    chatRepairTries = {};
    chatRepairCaps = {};
    chatLastRemoteIds = {};
    chatLastRemoteCount = 0;
    chatLastPushAt = 0;
    if (chatRepairTimer) { clearTimeout(chatRepairTimer); chatRepairTimer = null; }
  }
  /* v2.6 — 내 메시지 재전송은 클라이언트마다 최소 500ms 간격으로만 보낸다.
     online.js pushChat 이 350ms 디바운스 뒤 실제 쓰기를 하므로, 그 쓰기가 나간 뒤에만 다음 시도를 세도록
     간격을 둔다(연속 호출로 디바운스만 되풀이하며 재전송 횟수만 낭비하지 않게).
     재전송 횟수는 실제로 pushChat 을 부를 때만(창 포화 시 메시지당 최대 CHAT_REPAIR_MAX_TRIES) 센다. */
  function scheduleChatRepair(minWait) {
    if (chatRepairTimer) return;
    var wait = 500 - (Date.now() - chatLastPushAt);
    if (minWait && minWait > wait) wait = minWait;
    if (wait < 20) wait = 20;
    chatRepairTimer = setTimeout(function () {
      chatRepairTimer = null;
      try { flushChatRepair(); } catch (e) {}
    }, wait);
  }
  function flushChatRepair() {
    var myId = myUid();
    if (!myId) return;
    var now = Date.now();
    var pending = [];
    chatLog.forEach(function (c) {
      if (!c || !c.id || chatLastRemoteIds[c.id] || chatEvictedIds[c.id]) return;
      if (c.uid !== myId) return;
      if ((now - (c._at || 0)) > CHAT_REPAIR_MS) return;
      if ((chatRepairTries[c.id] || 0) >= chatRepairTryLimit(c.id)) return;
      pending.push(c);
    });
    if (!pending.length) return;
    var tNow = Date.now();
    if (tNow - chatLastPushAt < 450) { scheduleChatRepair(); return; }   /* online.js 350ms 디바운스가 끝나 실제 쓰기가 나간 뒤에만 */
    chatLastPushAt = tNow;
    pending.forEach(function (c) {
      chatRepairTries[c.id] = (chatRepairTries[c.id] || 0) + 1;
      /* 이번 쓰기에 실려 나간다 — 성공하면 원격에 있고(에코가 와도 online.js 가 걸러 조용함),
         다른 사람의 쓰기에 덮였으면 다음 스냅샷이 '없음'으로 다시 알려줘 재시도된다. */
      chatLastRemoteIds[c.id] = true;
    });
    if (window.AwardsOnline && window.AwardsOnline.pushChat) window.AwardsOnline.pushChat(chatLog);
  }
  function pushChatEntry(entry) {
    if (!entry || !entry.id) return false;
    if (chatSeenIds[entry.id]) return false;
    rememberNick(entry.uid, entry.nick);
    chatSeenIds[entry.id] = true;
    if (entry._at == null) entry._at = Date.now();
    chatLog.push(entry);
    if (chatLog.length > CHAT_MAX) {
      chatLog.slice(0, chatLog.length - CHAT_MAX).forEach(function (c) { if (c && c.id) markChatEvicted(c.id); });
      chatLog = chatLog.slice(-CHAT_MAX);
    }
    renderChatPanel();
    if (window.AwardsOnline && window.AwardsOnline.pushChat) { chatLastPushAt = Date.now(); window.AwardsOnline.pushChat(chatLog); }
    return true;
  }
  function sendChat(text) {
    text = String(text == null ? '' : text).trim().slice(0, 80);
    if (!text) return false;
    var idn = myChatIdentity();
    var now = Date.now();
    player.bubble = text.slice(0, 60); player.bubbleAt = now;
    pushChatEntry({ id: 'c-' + now.toString(36) + '-' + uidShort(), kind: 'say', uid: idn.uid, nick: idn.nick, avatar: idn.avatar, text: text, ts: now, _at: now });
    if (window.AwardsOnline && window.AwardsOnline.requestPresence) window.AwardsOnline.requestPresence();
    return true;
  }
  function applyRemoteChat(list) {
    try {
      list = list || [];
      var remoteIds = {};
      var merged = [];
      var nowRecv = Date.now();
      var myId = myUid();
      /* v2.6 — ① 원격 배열(list)의 순서가 유일한 기준이다.
         클라이언트마다 다른 로컬 수신 시각(_at)으로 정렬하면 원격 항목끼리 순서가 뒤집혀
         50개 슬라이스가 어긋나고 핑퐁(무한 재정렬)이 났다. 기존 로컬 항목은 객체만 재사용(표시 시각 유지)하고
         내용은 원격 값을 따른다. */
      list.forEach(function (m) {
        if (!m || !m.id) return;
        remoteIds[m.id] = true;
        if (m.uid) { var ck = rememberNick(m.uid, m.nick); if (ck && !isValidNick(m.nick)) m = { id: m.id, kind: m.kind, uid: m.uid, nick: ck, avatar: m.avatar, text: m.text, ts: m.ts }; }
        var local = null;
        for (var i = 0; i < chatLog.length; i++) if (chatLog[i].id === m.id) { local = chatLog[i]; break; }
        if (local) {
          local.kind = m.kind; local.uid = m.uid; local.nick = m.nick; local.avatar = m.avatar; local.text = m.text; local.ts = m.ts;
          merged.push(local);
        } else {
          merged.push({ id: m.id, kind: m.kind, uid: m.uid, nick: m.nick, avatar: m.avatar, text: m.text, ts: m.ts, _at: nowRecv });
        }
      });
      /* v2.6 — ② 원격에 없는 로컬 항목 중 '내가 방금 보낸 메시지'만 복구 후보로 끝에 덧붙인다.
         · 남의 메시지(c.uid !== myUid), 50개 밖으로 밀려난 메시지(evicted), 오래된 메시지,
           재전송 한도(CHAT_REPAIR_MAX_TRIES)를 넘긴 메시지는 절대 다시 넣지도, 재전송하지도 않는다. */
      var pending = [];
      var fullNow = (chatLog.length >= CHAT_MAX || list.length >= CHAT_MAX);
      chatLog.forEach(function (c) {
        if (!c || !c.id || remoteIds[c.id] || chatEvictedIds[c.id]) return;
        if (!myId || c.uid !== myId) return;
        if ((nowRecv - (c._at || 0)) > CHAT_REPAIR_MS) return;
        if ((chatRepairTries[c.id] || 0) >= chatRepairTryLimitFor(c.id, fullNow)) return;
        merged.push(c);
        pending.push(c);
      });
      /* v2.6 — ③ 50개 창: 앞에서 밀려난 항목은 evicted 로 기록해 절대 되살아나지 않게 한다 */
      if (merged.length > CHAT_MAX) {
        merged.slice(0, merged.length - CHAT_MAX).forEach(function (c) { if (c && c.id) markChatEvicted(c.id); });
        merged = merged.slice(-CHAT_MAX);
      }
      if (pending.length) {
        var aliveIds = {};
        merged.forEach(function (c) { aliveIds[c.id] = true; });
        pending = pending.filter(function (c) { return aliveIds[c.id]; });
      }
      var changed = merged.length !== chatLog.length;
      if (!changed) {
        for (var k = 0; k < merged.length; k++) {
          if (merged[k].id !== chatLog[k].id || merged[k].kind !== chatLog[k].kind || merged[k].nick !== chatLog[k].nick || merged[k].avatar !== chatLog[k].avatar || merged[k].text !== chatLog[k].text) { changed = true; break; }
        }
      }
      chatLog = merged;
      var first = !chatInitDone;
      chatInitDone = true;
      var fresh = 0;
      chatLog.forEach(function (c) {
        if (chatSeenIds[c.id]) return;
        chatSeenIds[c.id] = true;
        if (first) return;
        fresh++;
        if (c.kind === 'speech') playSpeechFx(c, true);
        else if (c.kind === 'award') showToast(t('toast.awardGivenRemote', { text: c.text }), 3600);
      });
      if (fresh && !chatPanelOpen) chatUnread += fresh;
      /* 바뀐 것도 새 것도 없으면 renderChatPanel 자체를 부르지 않는다 (같은 50개 반복 스냅샷에 DOM 무변) */
      if (changed || fresh) renderChatPanel();
      /* v2.6 — ④ 원격에 아직 반영 안 된 '내 메시지'만 다시 올린다(메시지당 최대 2회 · 시차를 두고).
         남의 메시지·50개 밖으로 밀려난 메시지는 재전송하지 않으므로 핑퐁 루프 0회 */
      chatLastRemoteIds = remoteIds;
      chatLastRemoteCount = list.length;
      if (pending.length) scheduleChatRepair();
      /* v2.6 — 디바운스(350ms)에 남아 있는 채팅 쓰기가 '바뀌기 전 목록'을 들고 나가면, 그 목록이 원격이 된 뒤
         내 화면과 어긋난 채 굳는다(남의 새 메시지를 되돌리는 낡은 쓰기). 그래서 목록이 바뀌었을 때
         · 재전송할 내 메시지가 없으면: 최신 목록(원격과 동일 — 시그니처가 같아 실제 쓰기는 안 나감)으로 교체하고,
         · 내 메시지 재전송이 예약된 직후(450ms 안)면: 그 최신 합집합으로 교체한다(디바운스 재시작). */
      if (changed && window.AwardsOnline && window.AwardsOnline.pushChat && (!pending.length || (Date.now() - chatLastPushAt) < 450)) {
        window.AwardsOnline.pushChat(chatLog);
      }
    } catch (e) {}
  }
  function renderChatPanel() {
    var listEl = $('chatList');
    var cnt = $('chatCount');
    if (cnt) cnt.textContent = chatLog.length ? '(' + chatLog.length + ')' : '';
    var badge = $('chatUnread');
    if (badge) {
      badge.textContent = chatUnread > 99 ? '99+' : String(chatUnread);
      badge.classList.toggle('hidden', chatUnread <= 0 || chatPanelOpen);
    }
    if (!listEl) return;
    var sig = JSON.stringify(chatLog.map(function (c) { return [c.id, c.kind, c.nick, c.avatar, c.text]; }));
    if (sig === chatPanelSig) return;
    chatPanelSig = sig;
    if (!chatLog.length) { listEl.innerHTML = '<div class="chat-empty">' + esc(t('chat.empty')) + '</div>'; return; }
    var existing = {};
    Array.prototype.forEach.call(listEl.children, function (ch) { var id = ch.getAttribute('data-chat-id'); if (id) existing[id] = ch; });
    Array.prototype.slice.call(listEl.children).forEach(function (ch) { if (!ch.getAttribute('data-chat-id')) listEl.removeChild(ch); });
    var prev = null;
    chatLog.forEach(function (c) {
      var node = existing[c.id];
      if (!node) {
        node = document.createElement('div');
        node.className = 'chat-item kind-' + (c.kind || 'say');
        node.setAttribute('data-chat-id', c.id);
        var av = document.createElement('span'); av.className = 'chat-av';
        av.style.backgroundImage = "url('" + ((SPRITE_MAP[c.avatar] || SPRITES[0]).src) + "')";
        var main = document.createElement('div'); main.className = 'chat-main';
        var metaEl = document.createElement('div'); metaEl.className = 'chat-meta';
        if (c.kind === 'speech') {
          var bd = document.createElement('span'); bd.className = 'chat-badge speech'; bd.textContent = '🏆 ' + t('chat.speechBadge');
          metaEl.appendChild(bd);
        } else if (c.kind === 'award') {
          var bd2 = document.createElement('span'); bd2.className = 'chat-badge award'; bd2.textContent = '🏆 ' + t('chat.awardBadge');
          metaEl.appendChild(bd2);
        }
        var nm = document.createElement('span'); nm.className = 'chat-nick'; nm.textContent = rememberNick(c.uid, c.nick) || c.nick || '손님';
        var tm = document.createElement('span'); tm.className = 'chat-time'; tm.textContent = fmtGbTime(c._at || c.ts);
        metaEl.appendChild(nm); metaEl.appendChild(tm);
        var tx = document.createElement('div'); tx.className = 'chat-text'; tx.textContent = c.text;
        main.appendChild(metaEl); main.appendChild(tx);
        node.appendChild(av); node.appendChild(main);
      }
      var wantNext = prev ? prev.nextSibling : listEl.firstChild;
      if (wantNext !== node) listEl.insertBefore(node, wantNext);
      prev = node;
    });
    var ids = {}; chatLog.forEach(function (c) { ids[c.id] = true; });
    Array.prototype.slice.call(listEl.children).forEach(function (ch) { var id = ch.getAttribute('data-chat-id'); if (id && !ids[id]) listEl.removeChild(ch); });
    listEl.scrollTop = listEl.scrollHeight;
  }
  function setChatPanel(open) {
    chatPanelOpen = !!open;
    if (dom.chatPanel) dom.chatPanel.classList.toggle('hidden', !chatPanelOpen);
    if (dom.chatToggleBtn) dom.chatToggleBtn.setAttribute('aria-expanded', chatPanelOpen ? 'true' : 'false');
    if (chatPanelOpen) { chatUnread = 0; syncDockHeight(); }
    chatPanelSig = '';
    renderChatPanel();
  }
  function toggleChatPanel() { setChatPanel(!chatPanelOpen); }
  /* ── 빠른 감정표현 8종 (이모지 + 한마디 + 살짝 통통) ── */
  function react(idx) {
    var r = REACTIONS[idx];
    if (!r) return false;
    var now = Date.now();
    var text = r.emoji + ' ' + r.text;
    player.bubble = text.slice(0, 60); player.bubbleAt = now; player.bounceAt = now;
    sfxPlay(SFX_REACT_KEYS[idx] || 'react0', { remote: false });
    /* v2.1 — 무대 보기 중이면 누가 무엇을 눌렀는지 플로팅 배지로도 보여줌 */
    addStageReaction(isValidNick(profile.nickname) ? profile.nickname : (nickCache[myUid()] || t('ticket.guest')), r.emoji, r.text, true);
    pushMyFx({ id: 'fx-' + now + '-' + uidShort(), kind: 'reaction', emoji: r.emoji, text: r.text, nick: isValidNick(profile.nickname) ? profile.nickname : '', ts: now });
    if (window.AwardsOnline && window.AwardsOnline.requestPresence) window.AwardsOnline.requestPresence();
    return true;
  }
  function applyReactionFx(fx) {
    var uid = fx._by || '';
    if (uid && uid === myUid()) return;
    if (uid && isValidNick(fx.nick)) rememberNick(uid, fx.nick);
    var text = String(fx.emoji || '') + ' ' + String(fx.text || '');
    var now = Date.now();
    for (var i = 0; i < peers.length; i++) {
      if (peers[i].uid === uid) {
        peers[i].bubble = text.slice(0, 60); peers[i].bubbleAt = now; peers[i].bubbleRecvAt = now; peers[i].bounceAt = now;
        break;
      }
    }
    /* v2.1 — 무대 보기 플로팅 리액션 배지 (닉네임은 uid 캐시에서) */
    addStageReaction(nickOfUid(uid) || (isValidNick(fx.nick) ? fx.nick : '') || '손님', fx.emoji, fx.text, false);
    /* v2.1 — 원격 감정표현도 같은 효과음 (이모지로 종류 판별 · 쓰로틀) */
    for (var j = 0; j < REACTIONS.length; j++) {
      if (REACTIONS[j].emoji === fx.emoji || REACTIONS[j].text === fx.text) {
        sfxPlay(SFX_REACT_KEYS[j], { remote: true });
        break;
      }
    }
  }
  /* ── 꽃 · 토마토 던지기 ── */
  function addProjectile(p) {
    projectiles.push(p);
    if (projectiles.length > 24) projectiles.splice(0, projectiles.length - 24);
  }
  function throwItem(item) {
    if (item !== 'flower' && item !== 'tomato') return false;
    var now = Date.now();
    if (now - lastThrowAt < THROW_COOLDOWN_MS) return false;
    lastThrowAt = now;
    throwCount++;
    var x0 = player.x, y0 = player.y - 46;
    if (player.seat) { var s = seatById(player.seat); if (s) { x0 = s.sx; y0 = s.sy - 54; } }
    var x1 = 480 + (Math.random() * 120 - 60), y1 = 322 + Math.random() * 26;
    var fx = { id: 'fx-' + now + '-' + uidShort(), kind: 'throw', item: item, x0: Math.round(x0), y0: Math.round(y0), x1: Math.round(x1), y1: Math.round(y1), ts: now };
    addProjectile({ id: fx.id, item: item, x0: x0, y0: y0, x1: x1, y1: y1, t0: now, dur: 760, arc: 170 });
    sfxPlay(item === 'tomato' ? 'throwTomato' : 'throwFlower', { remote: false });
    pushMyFx(fx);
    return true;
  }
  /* ── 🏆 상 건네기 (MC · 방장) — v2.7 공동수상(다중 선택) ── */
  function newGiveDraft() { return { targetUids: [], stage: true, awardSel: '0', awardCustom: '', message: '' }; }
  function openGiveAwardModal() {
    if (!amIMc()) { showToast(t('give.noPerm')); return; }
    modalState.giveDraft = newGiveDraft();
    openModal('giveAward');
  }
  /* v2.7 — 상 건네기 대상자 후보: 나 · 접속자 (무대 전체는 별도 옵션) */
  function giveTargetOptions() {
    var meUid = myUid() || 'local';
    var meNick = isValidNick(profile.nickname) ? profile.nickname : (nickCache[meUid] || t('ticket.guest'));
    var list = [{ uid: meUid, nick: meNick, mc: isMcUid(meUid), me: true }];
    peers.forEach(function (p) {
      if (!p || !p.uid) return;
      if (p.uid === meUid) return;
      for (var i = 0; i < list.length; i++) if (list[i].uid === p.uid) return;
      list.push({ uid: p.uid, nick: nickOfUid(p.uid) || p.nick || '손님', mc: isMcUid(p.uid), me: false });
    });
    return list;
  }
  function giveDraftNames(d) {
    var map = {};
    giveTargetOptions().forEach(function (o) { map[o.uid] = o.nick; });
    var out = [];
    (d.targetUids || []).forEach(function (u) { if (map[u]) out.push(map[u]); });
    return out;
  }
  function syncGiveTargetUi() {
    var d = modalState.giveDraft;
    var box = $('giveTarget');
    if (!d || !box) return;
    var stageCb = box.querySelector('input.give-target-cb[data-give-stage]');
    if (stageCb) { stageCb.checked = !!d.stage; if (stageCb.parentNode) stageCb.parentNode.classList.toggle('on', !!d.stage); }
    box.querySelectorAll('input.give-target-cb[data-give-uid]').forEach(function (cb) {
      var u = cb.getAttribute('data-give-uid') || '';
      var on = !d.stage && (d.targetUids || []).indexOf(u) >= 0;
      cb.checked = on;
      if (cb.parentNode) cb.parentNode.classList.toggle('on', on);
    });
    var note = $('givePickedNote');
    if (note) {
      var names = d.stage ? [] : giveDraftNames(d);
      if (!names.length) { note.textContent = t('give.picked', { names: t('give.stageTarget') }); note.classList.remove('joint'); }
      else if (names.length === 1) { note.textContent = t('give.picked', { names: names[0] }); note.classList.remove('joint'); }
      else { note.textContent = t('give.pickedJoint', { n: names.length, names: names.join(' · ') }); note.classList.add('joint'); }
    }
  }
  function renderGiveAwardModal() {
    var d = modalState.giveDraft || (modalState.giveDraft = newGiveDraft());
    if (!Array.isArray(d.targetUids)) d.targetUids = [];
    if (typeof d.stage !== 'boolean') d.stage = !d.targetUids.length;
    var html = modalHeader('🏆 ' + esc(t('give.title')));
    html += '<div class="modal-body"><p class="modal-sub">' + esc(t('give.sub')) + '</p>';
    /* 대상자 — v2.7 체크박스 다중 선택(여러 명 = 공동수상 · 무대 전체 = 전원) */
    html += '<div class="field"><label id="giveTargetLabel">' + esc(t('give.target')) + '</label>';
    html += '<div class="give-target-list" id="giveTarget" role="group" aria-labelledby="giveTargetLabel">';
    html += '<label class="give-target-opt give-target-stage' + (d.stage ? ' on' : '') + '"><input type="checkbox" class="give-target-cb" data-give-stage="1"' + (d.stage ? ' checked' : '') + '><span class="give-target-nick">' + esc(t('give.targetStage')) + '</span></label>';
    giveTargetOptions().forEach(function (o) {
      var on = !d.stage && d.targetUids.indexOf(o.uid) >= 0;
      var label = (o.mc ? '🎤 ' : '') + (o.me ? t('give.targetMe', { name: o.nick }) : o.nick);
      html += '<label class="give-target-opt' + (on ? ' on' : '') + '"><input type="checkbox" class="give-target-cb" data-give-uid="' + esc(o.uid) + '"' + (on ? ' checked' : '') + '><span class="give-target-nick">' + esc(label) + '</span></label>';
    });
    html += '</div><p class="give-target-hint">' + esc(t('give.targetHint')) + '</p>';
    html += '<p class="give-picked" id="givePickedNote" aria-live="polite"></p></div>';
    /* 시상 부문 */
    html += '<div class="field"><label for="giveAwardSel">' + esc(t('give.award')) + '</label><select id="giveAwardSel" class="input select">';
    meta.awards.forEach(function (a, i) {
      html += '<option value="' + i + '">' + esc(a.name || ('부문 ' + (i + 1))) + '</option>';
    });
    html += '<option value="__custom__">' + esc(t('give.awardCustomOpt')) + '</option></select></div>';
    html += '<div class="field' + (d.awardSel === '__custom__' ? '' : ' hidden') + '" id="giveAwardCustomField"><label for="giveAwardCustom">' + esc(t('give.awardCustomLabel')) + '</label><input id="giveAwardCustom" class="input" type="text" maxlength="60" autocomplete="off" placeholder="' + esc(t('give.awardCustomPh')) + '" value="' + esc(d.awardCustom) + '"></div>';
    /* 축하 한마디 */
    html += '<div class="field"><label for="giveAwardMsg">' + esc(t('give.message')) + '</label><input id="giveAwardMsg" class="input" type="text" maxlength="80" autocomplete="off" placeholder="' + esc(t('give.messagePh')) + '" value="' + esc(d.message) + '"></div>';
    html += '<p class="admin-note">' + esc(t('give.note')) + '</p></div>';
    html += '<div class="modal-foot"><button type="button" class="btn ghost foot-left" id="giveCtlBtn">🎛️ ' + esc(t('screenCtl.btn')) + '</button>';
    html += '<button type="button" class="btn ghost" id="giveResetBtn">🔄 ' + esc(t('screen.reset')) + '</button>';
    html += '<button type="button" class="btn ghost" id="giveCancel">' + esc(t('common.close')) + '</button>';
    html += '<button type="button" class="btn primary" id="giveSubmit">🏆 ' + esc(t('give.send')) + '</button></div>';
    dom.modalPanel.innerHTML = html;
    bindModalClose();
    var box = $('giveTarget'), selA = $('giveAwardSel'), cus = $('giveAwardCustom'), msg = $('giveAwardMsg');
    selA.value = d.awardSel || '0';
    /* v2.7 — 체크박스 다중 선택: 무대 전체 ↔ 개별 선택은 서로 배타적으로 토글 */
    box.addEventListener('change', function (ev) {
      var cb = ev.target;
      if (!cb || !cb.classList || !cb.classList.contains('give-target-cb')) return;
      if (cb.hasAttribute('data-give-stage')) {
        d.stage = !!cb.checked;
        if (d.stage) d.targetUids = [];
      } else {
        var u = cb.getAttribute('data-give-uid') || '';
        if (cb.checked) {
          d.stage = false;
          if (u && d.targetUids.indexOf(u) < 0) d.targetUids.push(u);
        } else {
          d.targetUids = d.targetUids.filter(function (x) { return x !== u; });
        }
      }
      syncGiveTargetUi();
    });
    selA.addEventListener('change', function () {
      d.awardSel = selA.value;
      var fld = $('giveAwardCustomField');
      if (fld) fld.classList.toggle('hidden', d.awardSel !== '__custom__');
      if (d.awardSel === '__custom__') { try { cus.focus(); } catch (e) {} }
    });
    cus.addEventListener('input', function () { d.awardCustom = cus.value; });
    msg.addEventListener('input', function () { d.message = msg.value; });
    syncGiveTargetUi();
    var grb = $('giveResetBtn');
    if (grb) grb.addEventListener('click', function () {
      if (resetScreen()) { modalState.giveDraft = null; closeModal(); }
    });
    var gcb = $('giveCtlBtn');
    if (gcb) gcb.addEventListener('click', function () { modalState.giveDraft = null; openScreenCtlModal(); });
    $('giveCancel').addEventListener('click', closeModal);
    $('giveSubmit').addEventListener('click', function () {
      d.awardSel = selA.value; d.awardCustom = cus.value; d.message = msg.value;
      var awardName = '';
      if (d.awardSel === '__custom__') awardName = (d.awardCustom || '').trim();
      else { var aw = meta.awards[Number(d.awardSel) || 0]; awardName = aw ? aw.name : ''; }
      if (!awardName) { showToast(t('give.needAward')); try { (d.awardSel === '__custom__' ? cus : selA).focus(); } catch (e) {} return; }
      doGiveAward({ targetUids: d.stage ? [] : d.targetUids.slice(), award: awardName, message: d.message });
      modalState.giveDraft = null;
      closeModal();
    });
  }
  /* v2.7 — 상 건네기(공동수상 지원). 호출 호환:
     · doGiveAward({ targetUids: [uid1, uid2], award, message })   — 새 다중 선택(빈 배열 = 무대 전체)
     · doGiveAward({ targetUid: uid, award, message })              — 기존 단독(빈 값 = 무대 전체)
     · doGiveAward(award, uid, msg) / doGiveAward(award, [uid1, uid2], msg) — 위치 인자 호환 */
  function doGiveAward(opts, legacyTarget, legacyMsg) {
    if (!amIMc()) return false;
    if (typeof opts === 'string') opts = { award: opts, targetUid: (legacyTarget == null ? '' : legacyTarget), message: legacyMsg == null ? '' : legacyMsg };
    opts = opts || {};
    var rawUids = [];
    if (Array.isArray(opts.targetUids)) rawUids = opts.targetUids.slice();
    else if (Array.isArray(opts.targetUid)) rawUids = opts.targetUid.slice();
    else if (opts.targetUid != null && opts.targetUid !== '') rawUids = [opts.targetUid];
    var targetUids = [], targetNicks = [];
    rawUids.forEach(function (raw, idx) {
      var uid = String(raw == null ? '' : raw).trim();
      if (!uid || targetUids.length >= 12) return;
      if (uid === 'local' || uid === myUid()) {
        uid = myUid() || 'local';
        if (targetUids.indexOf(uid) >= 0) return;
        targetUids.push(uid);
        targetNicks.push(isValidNick(profile.nickname) ? profile.nickname : (nickCache[uid] || t('ticket.guest')));
      } else {
        if (targetUids.indexOf(uid) >= 0) return;
        /* v2.1 — 닉네임 캐시 우선: 상대가 창을 내려 presence가 잠시 비어도 '게스트/GUEST'로 덮지 않는다 */
        var hint = (Array.isArray(opts.targetNicks) && isValidNick(opts.targetNicks[idx])) ? opts.targetNicks[idx] : opts.targetNick;
        targetUids.push(uid);
        targetNicks.push(nickOfUid(uid) || (isValidNick(hint) ? hint : '') || t('ticket.guest'));
      }
    });
    var joint = targetUids.length >= 2;
    var targetUid = targetUids.length ? targetUids[0] : '';
    var targetNick = targetUids.length ? targetNicks.join(' · ') : t('give.stageTarget');
    var award = String(opts.award || '').trim().slice(0, 60) || (meta.awards[0] ? meta.awards[0].name : t('give.defaultAward'));
    var message = String(opts.message || '').trim().slice(0, 80);
    var idn = myChatIdentity();
    var now = Date.now();
    var fx = { id: 'fx-' + now + '-' + uidShort(), kind: 'give', targetUid: targetUid, targetNick: targetNick,
      targetUids: targetUids, targetNicks: targetNicks, joint: joint, award: award, message: message, by: idn.uid, byNick: idn.nick, ts: now };
    fx.seq = bumpScreenSeq();                /* v2.4 — 화면 전환 순서 번호 (낙관적 전환 보호) */
    var notice = {
      id: 'a-' + now.toString(36) + '-' + uidShort(), kind: 'award', uid: idn.uid, nick: idn.nick, avatar: idn.avatar,
      text: '🏆 ' + (joint ? t('give.jointBadge') + ' · ' : '') + award + ' — ' + targetNick + (message ? ': ' + message : ''), ts: now, _at: now
    };
    pushChatEntry(notice);
    playGiveFx(fx, false);
    pushMyFx(fx);
    return true;
  }
  function playGiveFx(fx, remote) {
    var now = Date.now();
    /* v2.7 — 공동수상: targetUids/targetNicks 배열(옛 페이로드는 targetUid 단독과 동일하게 동작) */
    var uids = [];
    if (Array.isArray(fx.targetUids)) fx.targetUids.forEach(function (u) { u = String(u || ''); if (u && uids.indexOf(u) < 0 && uids.length < 12) uids.push(u); });
    else if (fx.targetUid) uids.push(String(fx.targetUid));
    var nicks = [];
    if (Array.isArray(fx.targetNicks)) fx.targetNicks.forEach(function (n) { nicks.push(String(n == null ? '' : n)); });
    var joint = uids.length >= 2;
    if (joint && nicks.length < 2) nicks = String(fx.targetNick || '').split(' · ').filter(function (x) { return !!x; });
    var winner = fx.targetNick || (joint ? nicks.join(' · ') : t('give.stageTarget'));
    var winNames = joint ? nicks : (uids.length === 1 ? [winner] : []);
    if (remote) adoptScreenSeq(fx.seq);      /* v2.4 — 원격 수여의 화면 전환 순서 번호 */
    uids.forEach(function (u, i) { if (nicks[i] != null) rememberNick(u, nicks[i]); });
    screenFlash = { kind: 'give', award: fx.award || '', winner: winner, winners: winNames, joint: joint, message: fx.message || '', until: now + 9000 };
    spawnConfetti(480, 250, 150, true);
    spawnConfetti(330, 330, 40, true);
    spawnConfetti(630, 330, 40, true);
    spotlightBoost = 2.9;
    podiumSpeech = { text: '🏆 ' + (joint ? t('give.jointBadge') + ' · ' : '') + (fx.award || '') + ' — ' + winner + (fx.message ? ' · ' + fx.message : ''), until: now + 8000 };
    uids.forEach(function (u) { trophies[u] = { award: fx.award || '', until: now + 12000 }; });   /* v2.7 — 공동수상자 전원 트로피 */
    /* v2.1 — 수상 결과를 스크린에 고정: 플래시·컨페티가 차분해진 뒤에도 다음 수여/발표·기본 스크린 전까지 유지 */
    setScreenResultLocal('give', fx.award || '', winner, fx.message || '', winNames);
    if (isHostOnline()) commitMeta({ silentAdmin: true });   /* 방장: keys.meta 로 전원·새 접속자에게 동기화 */
    else { persistMeta(); updateAllMetaUI(); }                  /* 게스트/지정 MC: 로컬 즉시 표시(원격 메타 도착 시 확인) */
    /* v2.1 — 🏆 수상 팡파르: 상 받는 순간(본인·타인·모든 접속자 화면)에 정확히 1번 */
    sfxPlay('give', { remote: !!remote });
    showToast(remote ? t(joint ? 'toast.giveRemoteJoint' : 'toast.giveRemote', { award: fx.award || '', name: winner }) : t(joint ? 'toast.giveDoneJoint' : 'toast.giveDone', { award: fx.award || '', name: winner }), 3400);
  }
  /* ── 🎤 사회자(MC) 지정/해제 — 방장 전용 ── */
  function toggleMc(uid) {
    if (!onlineStatus.joined || !onlineStatus.owner || onlineStatus.owner !== onlineStatus.uid) { showToast(t('mc.onlyHost')); return false; }
    uid = String(uid || '');
    if (!uid || uid === onlineStatus.owner) return false;
    if (!meta.mcUids) meta.mcUids = [];
    var i = meta.mcUids.indexOf(uid);
    var nm = nickOfUid(uid) || '손님';
    if (i >= 0) { meta.mcUids.splice(i, 1); showToast(t('mc.revoked', { name: nm })); }
    else { meta.mcUids.push(uid); showToast(t('mc.granted', { name: nm })); }
    commitMeta({ silentAdmin: true });
    updateMcUi();
    updateOnlineModalLive();
    return true;
  }
  /* ── v2.1 — 📺 무대 보기 플로팅 리액션 배지 (누가 무엇을 눌렀는지 이모지+한마디+닉네임) ── */
  function addStageReaction(nick, emoji, text, isMe) {
    if (!stageViewOpen || !dom.svReactions) return false;
    var now = Date.now();
    var item = { id: 'r' + now + '-' + Math.floor(Math.random() * 100000), nick: String(nick || '손님').slice(0, 16), emoji: String(emoji || ''), text: String(text || ''), me: !!isMe, until: now + 2600 };
    svReactions.push(item);
    if (svReactions.length > 8) svReactions.shift();
    var el = document.createElement('div');
    el.className = 'sv-react-badge' + (isMe ? ' me' : '');
    el.setAttribute('data-react-id', item.id);
    var e1 = document.createElement('span'); e1.className = 'svr-emoji'; e1.textContent = item.emoji;
    var e2 = document.createElement('span'); e2.className = 'svr-text'; e2.textContent = item.text;
    var e3 = document.createElement('span'); e3.className = 'svr-nick'; e3.textContent = item.nick;
    el.appendChild(e1); el.appendChild(e2); el.appendChild(e3);
    dom.svReactions.appendChild(el);
    while (dom.svReactions.children.length > 8) dom.svReactions.removeChild(dom.svReactions.firstChild);
    setTimeout(function () {
      try { if (el.parentNode) el.parentNode.removeChild(el); } catch (e) {}
      for (var i = svReactions.length - 1; i >= 0; i--) if (svReactions[i].id === item.id) svReactions.splice(i, 1);
    }, 2700);
    return true;
  }

  /* ── v2.1 — YouTube 미니 BGM 바 · 🎬 영상 창(팝업 모달) · 한 번에 플레이어 1개만 재생 ── */
  function ytEmbedUrl(id, extra) {
    return 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?mute=0&rel=0&playsinline=1&modestbranding=1' + (extra || '');
  }
  function bgmYtId() {
    if (screenKind() !== 'youtube') return '';
    return screenCfg().youtubeId || parseYouTubeId(screenCfg().youtubeUrl) || '';
  }
  function updateBgmBar() {
    if (!dom.bgmBar) return;
    dom.bgmBar.classList.toggle('bgm-collapsed', !!bgm.collapsed);
    if (dom.bgmToggleBtn) {
      dom.bgmToggleBtn.textContent = bgm.collapsed ? '▼' : '▲';
      dom.bgmToggleBtn.setAttribute('aria-expanded', bgm.collapsed ? 'false' : 'true');
      dom.bgmToggleBtn.setAttribute('aria-label', t('bgm.toggle'));
      dom.bgmToggleBtn.title = t('bgm.toggle');
    }
    if (dom.bgmPopBtn) {
      dom.bgmPopBtn.setAttribute('aria-label', t('bgm.pop'));
      dom.bgmPopBtn.title = t('bgm.pop');
    }
    if (dom.bgmPlayHint) dom.bgmPlayHint.classList.toggle('off', !!bgm.hintHidden || !!bgm.collapsed);
    if (dom.bgmLabel) dom.bgmLabel.textContent = '🎵 ' + t('bgm.label');
  }
  /* 미니 BGM 바: 맵에서 YouTube 화면일 때만 노출 · 무대 보기/영상 창이 열려 있으면 pip만 잠시 정지 */
  function syncBgmBar() {
    if (!dom.bgmBar) return;
    var id = bgmYtId();
    if (bgm.id !== id) { bgm.id = id; bgm.closed = false; bgm.hintHidden = false; }
    var showBar = currentScreen === 'map' && !!id && !bgm.closed;
    dom.bgmBar.classList.toggle('hidden', !showBar);
    if (!showBar) {
      if (bgm.sig !== 'stop') { bgm.sig = 'stop'; try { dom.bgmFrame.removeAttribute('src'); } catch (e) {} }
      syncBuiltinBgm('bgm-bar-off');           /* v2.2 — YouTube 미니 바가 없으면 내장 BGM 복귀 */
      return;
    }
    var mode = (stageViewOpen || videoModalOpen) ? 'off' : 'on';
    var sig = id + ':' + mode;
    if (bgm.sig !== sig) {
      bgm.sig = sig;
      try {
        if (mode === 'on') { dom.bgmFrame.src = ytEmbedUrl(id, ''); bgm.hintHidden = false; }
        else dom.bgmFrame.removeAttribute('src');
      } catch (e) {}
    }
    updateBgmBar();
    syncBuiltinBgm('bgm-bar');                 /* v2.2 — 영상/미니 바가 떠 있는 동안 내장 BGM 은 pause */
  }

  /* ══════════════════════════════════════════════════════════════════════
     v2.2 — 내장 배경음악(BGM) — assets/bgm.m4a (3분 40초 · loop 자동 반복 · 기본 0.28)
     · <audio loop preload="none">
     · v2.3 — 로비(첫 화면) 진입 즉시 play() 시도(boot)
       · 브라우저가 자동재생을 허용하면 로비 뜨자마자 바로 재생
       · 정책(NotAllowedError)으로 차단되면 콘솔 에러 0건으로 조용히 대기 → 첫 터치(로비 🎵 버튼·화면·입장 버튼) 1번에 즉시 재생
     · 사용자가 🎵 버튼으로 끄면 awards_v1_bgm=false 저장 → 다시 자동 재생하지 않음
     · 🔊/🔇 SFX 토글과 완전히 독립
     · YouTube(무대 보기·🎬 영상 창·미니 BGM 바)가 재생/대기 중이면 잠시 pause → 닫으면 복귀
     · 미지원·치명 오류는 콘솔 에러 0건으로 조용히 대기
     ══════════════════════════════════════════════════════════════════════ */
  function bgmRawIsOff() { var r = lsGetRaw(LS.bgm); return r === 'false' || r === '"false"' || r === 'off'; }
  function builtinBgmAudio() {
    if (bgmBuiltin.audio) return bgmBuiltin.audio;
    var a = dom.bgmAudio || $('bgmAudio');
    if (!a) return null;
    bgmBuiltin.audio = a;
    try { a.loop = true; a.volume = BGM_VOLUME; a.preload = 'none'; } catch (e0) {}
    try {
      a.addEventListener('error', function () {
        bgmBuiltin.unavailable = true; bgmBuiltin.errors++;
        bgmBuiltin.lastError = 'media-error';
        updateBgmBtn();
      });
      a.addEventListener('play', function () { updateBgmBtn(); });
      a.addEventListener('pause', function () { updateBgmBtn(); });
      a.addEventListener('playing', function () { updateBgmBtn(); });
      /* loop 이든 브라우저가 ended 를 보내든 항상 처음부터 다시 — 끊김 없는 반복 */
      a.addEventListener('ended', function () {
        bgmBuiltin.endedCount++;
        if (builtinBgmWanted()) {
          try { a.currentTime = 0; } catch (e1) {}
          builtinBgmAttempt('ended');
        }
        updateBgmBtn();
      });
    } catch (e) {}
    return a;
  }
  /* YouTube 영상(무대 보기 YouTube · 🎬 영상 창 · 유튜브 미니 BGM 바)이 재생/대기 중이면 내장 BGM 은 잠시 멈춤 */
  function ytAudioHoldsBuiltin() {
    if (videoModalOpen) return true;
    if (stageViewOpen && screenKind() === 'youtube' && !!bgmYtId()) return true;
    if (currentScreen === 'map' && !!bgmYtId() && !bgm.closed && !stageViewOpen && !videoModalOpen) return true;
    return false;
  }
  function builtinBgmWanted() { return !!(bgmBuiltin.on && !bgmBuiltin.unavailable && !ytAudioHoldsBuiltin()); }
  function builtinBgmPlaying() { var a = bgmBuiltin.audio; return !!(a && !a.paused && !a.ended); }
  function builtinBgmState() {
    var a = builtinBgmAudio();
    return {
      on: bgmBuiltin.on, playing: builtinBgmPlaying(), paused: a ? !!a.paused : null,
      held: ytAudioHoldsBuiltin(), wanted: builtinBgmWanted(),
      volume: a ? Math.round(a.volume * 100) / 100 : null,
      loop: a ? !!a.loop : null,
      preload: a ? (a.getAttribute('preload') || '') : '',
      src: a ? (a.getAttribute('src') || '') : '',
      currentSrc: a ? (a.currentSrc || '') : '',
      currentTime: a ? Math.round(a.currentTime * 1000) / 1000 : 0,
      duration: (a && isFinite(a.duration)) ? Math.round(a.duration * 1000) / 1000 : null,
      readyState: a ? a.readyState : 0,
      gestureSeen: bgmBuiltin.gestureSeen, pending: bgmBuiltin.pending,
      bootAttempted: bgmBuiltin.bootAttempted, needGesture: bgmBuiltin.needGesture,
      blocked: bgmBuiltin.blocked, plays: bgmBuiltin.plays, pauses: bgmBuiltin.pauses,
      endedCount: bgmBuiltin.endedCount, errors: bgmBuiltin.errors,
      unavailable: bgmBuiltin.unavailable, lastError: bgmBuiltin.lastError, lastReason: bgmBuiltin.lastReason
    };
  }
  function applyBgmBtnState(btn, icon) {
    if (!btn) return;
    var playing = builtinBgmPlaying();
    btn.classList.toggle('bgm-off', !bgmBuiltin.on);
    btn.classList.toggle('bgm-playing', playing);
    btn.setAttribute('aria-pressed', bgmBuiltin.on ? 'true' : 'false');
    btn.setAttribute('data-bgm-on', bgmBuiltin.on ? '1' : '0');
    btn.setAttribute('data-bgm-playing', playing ? '1' : '0');
    btn.setAttribute('aria-label', t('music.toggle'));
    btn.title = bgmBuiltin.on ? t('music.onTitle') : t('music.offTitle');
    if (icon) icon.textContent = '🎵';
  }
  /* v2.3 — 맵 HUD 🎵 과 로비 🎵 BGM 버튼이 같은 awards_v1_bgm 상태를 공유해 함께 갱신 */
  function updateBgmBtn() {
    applyBgmBtnState(dom.bgmBtn, dom.bgmIcon);
    applyBgmBtnState(dom.lobbyBgmBtn, dom.lobbyBgmIcon);
  }
  function builtinBgmAttempt(reason) {
    var a = builtinBgmAudio();
    if (!a) { updateBgmBtn(); return false; }
    if (!builtinBgmWanted()) { updateBgmBtn(); return false; }
    bgmBuiltin.bootAttempted = true;
    /* 자동재생 차단(NotAllowedError) 뒤 아직 새 사용자 제스처가 없으면 불필요한 재시도를 막는다 */
    if (bgmBuiltin.needGesture && !bgmBuiltin.gestureSeen) { updateBgmBtn(); return false; }
    /* 오프라인(비행기 모드 등)에선 3.5MB 스트리밍 요청을 보내지 않고 조용히 대기 → online 이벤트에 재시도 */
    try { if (typeof navigator !== 'undefined' && navigator.onLine === false) { bgmBuiltin.lastReason = 'offline'; updateBgmBtn(); return false; } } catch (eOff) {}
    if (!a.paused) { updateBgmBtn(); return true; }
    if (bgmBuiltin.pending) return false;
    bgmBuiltin.pending = true;
    bgmBuiltin.lastReason = reason || '';
    try { a.loop = true; a.volume = BGM_VOLUME; } catch (e0) {}
    var p;
    try { p = a.play(); } catch (e) {
      bgmBuiltin.pending = false; bgmBuiltin.blocked++;
      bgmBuiltin.needGesture = true;
      bgmBuiltin.lastError = String((e && e.message) || e);
      updateBgmBtn(); return false;
    }
    if (p && typeof p.then === 'function') {
      p.then(function () {
        bgmBuiltin.pending = false; bgmBuiltin.plays++; bgmBuiltin.lastError = ''; bgmBuiltin.needGesture = false;
        if (!builtinBgmWanted()) { try { a.pause(); bgmBuiltin.pauses++; } catch (e1) {} }
        updateBgmBtn();
      }).catch(function (err) {
        bgmBuiltin.pending = false;
        var name = (err && err.name) || '';
        if (name === 'NotAllowedError') {
          bgmBuiltin.blocked++;
          bgmBuiltin.needGesture = true;
        }
        else if (name === 'AbortError') { /* pause() 로 중단된 재생 시도 — 정상 흐름 */ }
        else { bgmBuiltin.errors++; bgmBuiltin.unavailable = true; }
        bgmBuiltin.lastError = name || String(err || '');
        updateBgmBtn();
        /* 제스처 없이 시도한 play() 가 막힌 뒤 이미 제스처가 들어온 상태면 1번만 즉시 재시도 */
        if (name === 'NotAllowedError' && bgmBuiltin.gestureSeen && reason !== 'gesture-retry' && builtinBgmWanted()) {
          bgmBuiltin.needGesture = false;
          setTimeout(function () { builtinBgmAttempt('gesture-retry'); }, 0);
        }
      });
    } else {
      bgmBuiltin.pending = false; bgmBuiltin.plays++; bgmBuiltin.needGesture = false; updateBgmBtn();
    }
    return !a.paused;
  }
  function builtinBgmPause(reason) {
    var a = builtinBgmAudio();
    if (!a) return;
    if (reason) bgmBuiltin.lastReason = reason;
    if (!a.paused) { try { a.pause(); bgmBuiltin.pauses++; } catch (e) {} }
    updateBgmBtn();
  }
  /* 내장 BGM 상태를 현재 화면(무대 보기/영상 창/미니 BGM 바/화면 종류)에 맞춤 */
  function syncBuiltinBgm(reason) {
    var a = builtinBgmAudio();
    if (!a) { updateBgmBtn(); return; }
    if (builtinBgmWanted()) {
      /* v2.3 — 부팅 시 자동재생을 시도했으면(bootAttempted) 제스처 전에도 허용 여부는 브라우저가 판단 */
      if (bgmBuiltin.gestureSeen || bgmBuiltin.bootAttempted) builtinBgmAttempt(reason || 'sync');
    } else {
      if (reason) bgmBuiltin.lastReason = ytAudioHoldsBuiltin() ? 'yt-hold' : reason;
      if (!a.paused) {
        try { a.pause(); bgmBuiltin.pauses++; } catch (e) {}
      } else if (bgmBuiltin.pending) {
        /* 로딩 중이던 play() 취소 → AbortError 는 조용히 무시 */
        try { a.pause(); } catch (e2) {}
      }
    }
    updateBgmBtn();
  }
  /* 첫 사용자 제스처(포인터·터치·키보드·클릭) — 차단(NotAllowedError)으로 대기하던 BGM 을 즉시 재생 */
  function builtinBgmGesture(e) {
    if (e && e.target && e.target.closest && e.target.closest('#bgmBtn, #lobbyBgmBtn')) return;
    bgmBuiltin.gestureSeen = true;
    bgmBuiltin.needGesture = false;
    if (builtinBgmWanted() && !builtinBgmPlaying() && !bgmBuiltin.pending) builtinBgmAttempt('gesture');
    updateBgmBtn();
  }
  /* v2.3 — 로비(첫 화면) 진입 즉시 내장 BGM 재생 시도 (awards_v1_bgm ON 일 때만 · 허용/차단은 브라우저 판단) */
  function builtinBgmBoot() {
    if (builtinBgmWanted()) builtinBgmAttempt('boot');
    updateBgmBtn();
  }
  /* v2.3 — 🎵 버튼(로비·맵 HUD 공용) 클릭: 아직 시작 전이면 끄지 않고 재생 시작, 재생 중/꺼짐이면 ON/OFF 토글 */
  function onBgmButtonClick(e) {
    if (e && e.stopPropagation) e.stopPropagation();
    if (bgmBuiltin.on && !builtinBgmPlaying() && !bgmBuiltin.pending && !bgmBuiltin.unavailable && !ytAudioHoldsBuiltin()) {
      bgmBuiltin.gestureSeen = true;
      bgmBuiltin.needGesture = false;
      builtinBgmAttempt('btn-first');
      updateBgmBtn();
      return;
    }
    toggleBuiltinBgm();
  }
  function bindBuiltinBgmUnlock() {
    var opts = { capture: true, passive: true };
    ['pointerdown', 'touchstart', 'keydown', 'click'].forEach(function (ev) {
      try { window.addEventListener(ev, builtinBgmGesture, opts); } catch (e) {}
    });
    /* 오프라인으로 대기하던 중 연결이 돌아오면 재개 */
    try { window.addEventListener('online', function () { syncBuiltinBgm('online'); }); } catch (e2) {}
  }
  function setBuiltinBgm(on, silent) {
    bgmBuiltin.on = !!on;
    lsSet(LS.bgm, bgmBuiltin.on);
    if (bgmBuiltin.on) {
      bgmBuiltin.gestureSeen = true;      /* 사용자가 직접 켠 것 = 사용자 제스처 */
      bgmBuiltin.needGesture = false;
      if (builtinBgmWanted()) builtinBgmAttempt('toggle-on');
    } else {
      builtinBgmPause('toggle-off');
    }
    updateBgmBtn();
    if (!silent) showToast(bgmBuiltin.on ? t('toast.musicOn') : t('toast.musicOff'), 1600);
  }
  function toggleBuiltinBgm() { setBuiltinBgm(!bgmBuiltin.on); return bgmBuiltin.on; }
  function openVideoModal(vid) {
    vid = vid || bgmYtId();
    if (!vid) return false;
    if (modalState.open) closeModal();
    videoModalOpen = true;
    /* 뒤에서 무대 보기 svFrame / 미니 pip 가 같이 재생되지 않도록 정지 */
    if (dom.svMedia) { dom.svMedia.innerHTML = ''; dom.svMedia.setAttribute('data-sig', ''); }
    syncBgmBar();
    openModal('video');
    return true;
  }
  function renderVideoModal() {
    var vid = bgmYtId();
    if (!vid) { closeModal(); return; }
    var html = modalHeader('🎬 ' + esc(t('stageView.ytPop')));
    html += '<div class="modal-body"><div class="yt-pop-wrap"><iframe id="ytPopFrame" class="yt-pop-frame" src="' + esc(ytEmbedUrl(vid, '&autoplay=1')) + '" title="YouTube" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>';
    html += '<p class="admin-note">' + esc(t('stageView.ytPopNote')) + '</p></div>';
    html += '<div class="modal-foot"><a class="btn sm ghost foot-left" id="videoOpenYt" href="https://www.youtube.com/watch?v=' + esc(encodeURIComponent(vid)) + '" target="_blank" rel="noopener noreferrer">↗ ' + esc(t('stageView.ytOpen')) + '</a>';
    html += '<button type="button" class="btn primary" id="videoCloseBtn">✕ ' + esc(t('common.close')) + '</button></div>';
    dom.modalPanel.innerHTML = html;
    bindModalClose();
    var cb = $('videoCloseBtn');
    if (cb) cb.addEventListener('click', closeModal);
  }

  /* ── 📺 무대 보기 오버레이 ── */
  function openStageView() {
    if (currentScreen !== 'map') return false;
    if (!player.seat) { showToast(t('stageView.needSeat')); return false; }
    if (modalState.open) closeModal();
    stageViewOpen = true;
    mediaHintHidden = false;
    if (dom.stageView) dom.stageView.classList.remove('hidden');
    document.body.classList.add('stage-view-open');
    stageViewSize = { w: 0, h: 0, dpr: 0 };
    refreshStageView();
    drawStageViewNow();
    syncBgmBar();                       /* v2.1 — 미니 BGM pip 정지(중복 재생 방지) 후 무대 보기 iframe 이 재생 */
    return true;
  }
  function closeStageView() {
    if (!stageViewOpen) return;
    stageViewOpen = false;
    if (dom.stageView) dom.stageView.classList.add('hidden');
    document.body.classList.remove('stage-view-open');
    if (dom.svMedia) { dom.svMedia.innerHTML = ''; dom.svMedia.setAttribute('data-sig', ''); }
    if (dom.svReactions) dom.svReactions.innerHTML = '';
    svReactions = [];
    mediaHintHidden = false;
    syncBgmBar();                       /* v2.1 — 무대 보기 닫으면 메인 맵 미니 BGM 바 복귀 */
  }
  function drawStageViewNow() { try { drawStageView(lastFrameT || performance.now()); } catch (e) {} }
  function refreshStageView() {
    if (!stageViewOpen) return;
    renderStageMedia();
    updateStageNav();
  }
  function updateStageNav() {
    var cfg = screenCfg();
    var n = (cfg.slides || []).length;
    var isSlides = screenKind() === 'slides' && n > 1;
    if (dom.svSlides) dom.svSlides.classList.toggle('hidden', !isSlides);
    if (dom.svSlideNote) {
      var showNote = screenKind() === 'slides' && n > 1 && !amIMc();
      dom.svSlideNote.classList.toggle('hidden', !showNote);
      if (showNote) dom.svSlideNote.textContent = t('stageView.guestSlideNote');
    }
    if (isSlides) {
      var idx = currentSlideIndex();
      if (dom.svSlideNum) dom.svSlideNum.textContent = (idx + 1) + ' / ' + n;
      if (dom.svPrev) dom.svPrev.disabled = !amIMc();
      if (dom.svNext) dom.svNext.disabled = !amIMc();
    }
    if (dom.svAwardName) {
      var aw = currentAward();
      if (meta.result) {
        dom.svAwardName.textContent = meta.result.award || '—';
        var rJointSv = !!(meta.result.winners && meta.result.winners.length >= 2);
        if (dom.svAwardWinner) dom.svAwardWinner.textContent = meta.result.winner ? ('🏆 ' + (rJointSv ? t('give.jointBadge') + ' · ' : '') + meta.result.winner) : '';
        if (dom.svAwardComment) dom.svAwardComment.textContent = meta.result.message || '';
      } else if (meta.announce) {
        dom.svAwardName.textContent = meta.announce.name || '—';
        if (dom.svAwardWinner) dom.svAwardWinner.textContent = (meta.announce.candidates && meta.announce.candidates.length) ? (t('screen.candidates') + ' ' + meta.announce.candidates.join(' · ')) : '';
        if (dom.svAwardComment) dom.svAwardComment.textContent = '';
      } else if ((meta.screenMode || 'main') === 'main') {
        /* v2.2 — 기본 스크린 = 행사 정보 메인 (상 이름·후보·수상자 미표시) */
        var mi = mainScreenInfo();
        dom.svAwardName.textContent = mi.title || '—';
        if (dom.svAwardWinner) dom.svAwardWinner.textContent = mi.subtitle || '';
        if (dom.svAwardComment) dom.svAwardComment.textContent = [mi.date, mi.line].filter(function (x) { return !!x; }).join(' · ');
      } else {
        dom.svAwardName.textContent = aw ? (aw.name || '—') : (currentScreenLine() || '—');
        if (dom.svAwardWinner) dom.svAwardWinner.textContent = aw && aw.winner ? ('🏆 ' + aw.winner) : '';
        if (dom.svAwardComment) dom.svAwardComment.textContent = aw && aw.comment ? aw.comment : '';
      }
    }
    updateMcUi();
  }
  function renderStageMedia() {
    if (!dom.svMedia) return;
    var cfg = screenCfg();
    var kind = screenKind();
    var sig = kind + '|' + (cfg.youtubeId || '') + '|' + (cfg.gsheetUrl || '') + '|' + (cfg.discordUrl || '') + '|' + ((cfg.slides || []).length) + '|' + currentSlideIndex();
    if (dom.svMedia.getAttribute('data-sig') === sig) return;
    dom.svMedia.setAttribute('data-sig', sig);
    if (kind === 'title') {
      dom.svMedia.innerHTML = '';
      dom.svMedia.classList.add('hidden');
      return;
    }
    dom.svMedia.classList.remove('hidden');
    mediaHintHidden = false;
    if (kind === 'youtube') {
      var vid = cfg.youtubeId || parseYouTubeId(cfg.youtubeUrl);
      if (!vid) { dom.svMedia.innerHTML = '<div class="sv-media-empty">' + esc(t('admin.screen.ytBad')) + '</div>'; return; }
      dom.svMedia.innerHTML =
        '<div class="sv-frame-wrap" id="svYtWrap">' +
        '<iframe id="svFrame" class="sv-frame" src="' + esc(ytEmbedUrl(vid, '')) + '" title="YouTube" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe>' +
        '<div class="sv-play-hint" id="svPlayHint">' + esc(t('stageView.playHint')) + '</div>' +
        '</div>' +
        /* v2.1 — YouTube 잘림 수정 + 별도 크게 보기 2종 */
        '<div class="sv-yt-actions">' +
        '<button type="button" class="btn sm primary" id="svYtPopBtn">🎬 ' + esc(t('stageView.ytPop')) + '</button>' +
        '<a class="btn sm ghost" id="svYtOpen" href="https://www.youtube.com/watch?v=' + esc(encodeURIComponent(vid)) + '" target="_blank" rel="noopener noreferrer">↗ ' + esc(t('stageView.ytOpen')) + '</a>' +
        '</div>';
      var _pb = $('svYtPopBtn');
      if (_pb) _pb.addEventListener('click', function () { openVideoModal(vid); });
    } else if (kind === 'gsheet') {
      var gs = parseGSheetEmbed(cfg.gsheetUrl) || '';
      if (!gs) { dom.svMedia.innerHTML = '<div class="sv-media-empty">' + esc(t('admin.screen.gsBad')) + '</div>'; return; }
      dom.svMedia.innerHTML =
        '<div class="sv-frame-wrap" id="svGsWrap">' +
        '<iframe id="svFrame" class="sv-frame" src="' + esc(gs) + '" title="Google Slides" allow="fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe>' +
        '</div>' +
        '<p class="sv-media-note">' + esc(t('stageView.gsNote')) + '</p>';
    } else if (kind === 'slides') {
      var slides = cfg.slides || [];
      var idx = currentSlideIndex();
      var src = slides[idx] || '';
      if (!src) { dom.svMedia.innerHTML = '<div class="sv-media-empty">' + esc(t('admin.screen.slEmpty')) + '</div>'; return; }
      dom.svMedia.innerHTML =
        '<div class="sv-slide-box"><img id="svSlideImg" class="sv-slide-img" alt="' + esc(t('stageView.slideAlt', { n: idx + 1 })) + '" src="' + esc(src) + '"></div>' +
        '<div class="sv-slide-num-big" id="svSlideNumBig">' + (idx + 1) + ' / ' + slides.length + '</div>';
    } else if (kind === 'discord') {
      var du = cfg.discordUrl || '';
      dom.svMedia.innerHTML =
        '<div class="sv-discord">' +
        '<div class="sv-discord-ico" aria-hidden="true">🎧</div>' +
        '<p class="sv-discord-title">' + esc(t('stageView.discordTitle')) + '</p>' +
        (du ? '<a class="btn primary sv-discord-btn" id="svDiscordOpen" href="' + esc(du) + '" target="_blank" rel="noopener noreferrer">' + esc(t('stageView.discordOpen')) + '</a>' : '<div class="sv-media-empty">' + esc(t('admin.screen.dcBad')) + '</div>') +
        '</div>';
    }
  }
  function hideMediaHint() {
    if (mediaHintHidden) return;
    mediaHintHidden = true;
    var h = $('svPlayHint');
    if (h) h.classList.add('hidden');
  }
  function changeSlide(delta) {
    if (screenKind() !== 'slides') return false;
    var n = (screenCfg().slides || []).length;
    if (!n) return false;
    if (!amIMc()) { showToast(t('stageView.onlyHost')); return false; }
    var idx = (currentSlideIndex() + (Number(delta) || 0) + n) % n;
    meta.screen.slideIndex = idx;
    persistMeta();
    updateAllMetaUI();
    refreshStageView();
    if (window.AwardsOnline && window.AwardsOnline.isConnected && window.AwardsOnline.isConnected() && window.AwardsOnline.setSlideIndex) {
      window.AwardsOnline.setSlideIndex(idx);
    }
    return true;
  }
  function applyRemoteSlide(n) {
    if (!meta || !meta.screen) return;
    var len = (meta.screen.slides || []).length;
    if (!len) return;
    n = clamp(Math.round(Number(n) || 0), 0, len - 1);
    if (meta.screen.slideIndex === n) return;
    meta.screen.slideIndex = n;
    persistMeta();
    updateAllMetaUI();
    refreshStageView();
    showToast(t('stageView.slideMoved', { n: n + 1, total: len }), 2200);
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
    if (!drink) return false;
    if (drink.pct <= 0) { drink = null; updateDrinkDock(); showToast(t('drink.finished')); return false; }
    drink.pct = Math.max(0, drink.pct - 25);
    var finished = drink.pct <= 0;
    /* v2.1 — 0% 가 되는 즉시 손에 든 컵을 없앤다 (presence drink:null 로 전원 동기화 · 다시 주문할 때만 새 컵) */
    if (finished) drink = null;
    updateDrinkDock();
    if (window.AwardsOnline && window.AwardsOnline.requestPresence) window.AwardsOnline.requestPresence();
    if (finished) showToast(t('drink.finished'));
    return true;
  }
  function updateDrinkDock() {
    if (!dom.drinkDock) return;
    var has = !!drink && drink.pct > 0;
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
    /* 스크린 내용 (v2.0: 제목 · YouTube · Google Slides · 이미지 슬라이드 · Discord · 수상 플래시) */
    drawScreenBody(c, s, tNow, false);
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

  /* ── v2.7 — 공동수상 수상자 이름 줄바꾸기: ' · ' 경계에서 이름을 통째로 유지하며 maxW 안에 패킹 ── */
  function packWinnerNames(c, names, maxW) {
    var sep = ' · ';
    var out = [], cur = '';
    for (var i = 0; i < names.length; i++) {
      var nm = String(names[i] == null ? '' : names[i]).trim();
      if (!nm) continue;
      if (c.measureText(nm).width > maxW) {
        if (cur) { out.push(cur); cur = ''; }
        var parts = wrapLines(c, nm, maxW, 99);
        for (var j = 0; j < parts.length; j++) {
          if (j < parts.length - 1) out.push(parts[j]); else cur = parts[j];
        }
        continue;
      }
      var test = cur ? (cur + sep + nm) : nm;
      if (cur && c.measureText(test).width > maxW) { out.push(cur); cur = nm; } else cur = test;
    }
    if (cur) out.push(cur);
    return out;
  }
  /* ── v2.7 — 공동수상 배지 + 수상자 전원 이름(자동 줄바꿈·축소로 잘림 0) ── */
  function drawJointWinners(c, s, cx, names, hasMessage) {
    c.textAlign = 'center'; c.textBaseline = 'middle';
    var badge = '🏆 ' + t('give.jointBadge');
    c.font = fontPx(9.5, 700);
    var bw = Math.min(s.w - 30, c.measureText(badge).width + 18);
    var bcy = s.y + 62;
    fillRR(c, cx - bw / 2, bcy - 8, bw, 16, 8, 'rgba(242,201,94,0.20)');
    strokeRR(c, cx - bw / 2, bcy - 8, bw, 16, 8, 'rgba(242,201,94,0.85)', 1.2);
    c.fillStyle = '#ffe9a8';
    c.fillText(badge, cx, bcy + 0.5);
    var top = s.y + 74;
    var bottom = s.y + (hasMessage ? 126 : 148);
    var regionH = bottom - top;
    var maxW = s.w - 24;
    var sizes = [15, 14, 13, 12, 11, 10.5, 10, 9.5, 9, 8.5, 8, 7.5, 7, 6.5, 6, 5.5, 5];
    var lines = [], fs = sizes[sizes.length - 1];
    for (var i = 0; i < sizes.length; i++) {
      fs = sizes[i];
      c.font = fontPx(fs, 700);
      lines = packWinnerNames(c, names, maxW);
      if (!lines.length) return;
      if (lines.length * (fs + 3) <= regionH) break;
    }
    var step = fs + 3;
    var total = lines.length * step;
    if (total > regionH) {           /* 최소 글자로도 넘치면 받침선 안에 맞게 한 번 더 축소 */
      fs = Math.max(4, Math.floor(fs * (regionH / total) * 10) / 10);
      step = regionH / lines.length;
      total = regionH;
    }
    c.font = fontPx(fs, 700);
    c.fillStyle = '#ffe9a8';
    var y0 = top + (regionH - total) / 2 + step / 2;
    for (var li = 0; li < lines.length; li++) c.fillText(lines[li], cx, y0 + li * step);
  }
  /* ── 대형 스크린 내용 (맵 · 무대 보기 공용) ── */
  function drawScreenBody(c, s, tNow, forStageView) {
    var p = pal;
    var cx = s.x + s.w / 2;
    /* ① 발표 플래시 — 부문 발표 / MC 상 건네기 */
    if (screenFlash && Date.now() < screenFlash.until) {
      var fl = screenFlash;
      c.save();
      c.beginPath(); c.rect(s.x, s.y, s.w, s.h); c.clip();
      var g2 = c.createLinearGradient(s.x, s.y, s.x, s.y + s.h);
      g2.addColorStop(0, 'rgba(70,46,8,0.95)'); g2.addColorStop(1, 'rgba(32,19,4,0.95)');
      c.fillStyle = g2; c.fillRect(s.x, s.y, s.w, s.h);
      var tt = tNow / 1000;
      for (var i = 0; i < 9; i++) {
        var sx = s.x + ((i * 47 + Math.floor(tt * 26)) % s.w);
        var sy = s.y + 8 + ((i * 53) % Math.max(10, s.h - 16));
        c.fillStyle = 'rgba(255,233,168,' + (0.22 + 0.22 * Math.sin(tt * 4 + i)) + ')';
        starPath(c, sx, sy, 4, 5, 2); c.fill();
      }
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = p.gold; c.font = fontSmall(10);
      c.fillText('★  ' + (fl.kind === 'give' ? 'AWARD PRESENTED' : 'NOW ANNOUNCING') + '  ★', cx, s.y + 17);
      var isJointF = !!(fl.joint && fl.winners && fl.winners.length >= 2);
      var t1 = fl.award || '';
      var f1 = fitSize(c, t1, s.w - 26, 700, isJointF ? 17 : 22, isJointF ? 10 : 12);
      c.font = fontPx(f1, 700); c.fillStyle = '#fff3c4';
      c.fillText(ellipsize(c, t1, s.w - 26), cx, s.y + (isJointF ? 44 : s.h * 0.40));
      if (isJointF) {
        drawJointWinners(c, s, cx, fl.winners, !!fl.message);       /* v2.7 — 공동수상: 배지 + 전원 이름 자동 줄바꿈·축소 */
      } else {
        var t2 = '🏆 ' + (fl.winner || '');
        var f2 = fitSize(c, t2, s.w - 30, 700, 16, 10);
        c.font = fontPx(f2, 700); c.fillStyle = '#ffe9a8';
        c.fillText(ellipsize(c, t2, s.w - 30), cx, s.y + s.h * 0.60);
      }
      if (fl.message) {
        c.font = fontSmall(isJointF ? 10 : 11); c.fillStyle = 'rgba(255,247,230,0.92)';
        c.fillText(ellipsize(c, fl.message, s.w - 28), cx, s.y + (isJointF ? 138 : s.h * 0.78));
      }
      c.restore();
      return;
    }
    /* ①-b v2.1 — 고정된 마지막 수상 결과: 강한 플래시 종료 후에도 다음 수여/발표·🔄 기본 스크린 전까지 유지 */
    var pinned = (meta && meta.result && (meta.result.award || meta.result.winner)) ? meta.result : null;
    if (pinned) {
      c.save();
      c.beginPath(); c.rect(s.x, s.y, s.w, s.h); c.clip();
      var gp = c.createLinearGradient(s.x, s.y, s.x, s.y + s.h);
      gp.addColorStop(0, 'rgba(52,35,9,0.96)'); gp.addColorStop(1, 'rgba(26,16,4,0.96)');
      c.fillStyle = gp; c.fillRect(s.x, s.y, s.w, s.h);
      var tp = tNow / 1000;
      for (var pi = 0; pi < 6; pi++) {
        var pxs = s.x + ((pi * 61 + Math.floor(tp * 9)) % s.w);
        var pys = s.y + 12 + ((pi * 47) % Math.max(10, s.h - 24));
        var ptw = 0.3 + 0.3 * Math.sin(tp * 2.1 + pi * 1.7);
        c.fillStyle = 'rgba(255,233,168,' + ptw.toFixed(3) + ')';
        starPath(c, pxs, pys, 4, 5, 2); c.fill();
      }
      c.strokeStyle = 'rgba(242,201,94,0.7)'; c.lineWidth = 2;
      c.strokeRect(s.x + 4.5, s.y + 4.5, s.w - 9, s.h - 9);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = p.gold; c.font = fontSmall(10);
      c.fillText('★  ' + (pinned.kind === 'give' ? 'AWARD PRESENTED' : 'NOW ANNOUNCING') + '  ★', cx, s.y + 17);
      var isJointP = !!(pinned.winners && pinned.winners.length >= 2);
      var pr1 = pinned.award || '';
      var pf1 = fitSize(c, pr1, s.w - 26, 700, isJointP ? 17 : 21, isJointP ? 10 : 12);
      c.font = fontPx(pf1, 700); c.fillStyle = '#fff3c4';
      c.fillText(ellipsize(c, pr1, s.w - 26), cx, s.y + (isJointP ? 44 : s.h * 0.40));
      if (isJointP) {
        drawJointWinners(c, s, cx, pinned.winners, !!pinned.message);   /* v2.7 — 공동수상 고정 결과 */
      } else {
        var pr2 = '🏆 ' + (pinned.winner || '');
        var pf2 = fitSize(c, pr2, s.w - 30, 700, 16, 10);
        c.font = fontPx(pf2, 700); c.fillStyle = '#ffe9a8';
        c.fillText(ellipsize(c, pr2, s.w - 30), cx, s.y + s.h * 0.60);
      }
      if (pinned.message) {
        c.font = fontSmall(isJointP ? 10 : 11); c.fillStyle = 'rgba(255,247,230,0.92)';
        c.fillText(ellipsize(c, pinned.message, s.w - 28), cx, s.y + (isJointP ? 138 : s.h * 0.78));
      }
      c.restore();
      return;
    }
    /* ①-c v2.1 — 두구두구 발표: 'ㅇㅇ 부문' + 후보가 있을 때만 후보 목록 (수상자 이름은 아직 안 뜸) */
    var ann = (meta && meta.announce && (meta.announce.name || (meta.announce.candidates && meta.announce.candidates.length))) ? meta.announce : null;
    if (ann) {
      c.save();
      c.beginPath(); c.rect(s.x, s.y, s.w, s.h); c.clip();
      var ga = c.createLinearGradient(s.x, s.y, s.x, s.y + s.h);
      ga.addColorStop(0, 'rgba(28,20,66,0.97)'); ga.addColorStop(1, 'rgba(12,8,30,0.97)');
      c.fillStyle = ga; c.fillRect(s.x, s.y, s.w, s.h);
      var ta = tNow / 1000;
      /* 두구두구… 박자에 맞춰 천천히 깜빡이는 보더 + 별 */
      var pulse = 0.55 + 0.45 * Math.sin(ta * 7.5);
      c.strokeStyle = 'rgba(242,201,94,' + (0.35 + 0.45 * pulse).toFixed(3) + ')'; c.lineWidth = 2;
      c.strokeRect(s.x + 4.5, s.y + 4.5, s.w - 9, s.h - 9);
      for (var ai = 0; ai < 5; ai++) {
        var axs = s.x + ((ai * 73 + Math.floor(ta * 12)) % s.w);
        var ays = s.y + 12 + ((ai * 41) % Math.max(10, s.h - 24));
        c.fillStyle = 'rgba(200,180,255,' + (0.22 + 0.25 * pulse).toFixed(3) + ')';
        starPath(c, axs, ays, 4, 4.5, 2); c.fill();
      }
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = p.gold; c.font = fontSmall(10);
      c.fillText('★  NOW ANNOUNCING  ★', cx, s.y + 17);
      var an1 = ann.name || '';
      var candsA = Array.isArray(ann.candidates) ? ann.candidates : [];
      var anFs = fitSize(c, an1, s.w - 26, 700, 22, 12);
      c.font = fontPx(anFs, 700); c.fillStyle = '#fff7e6';
      var anY = candsA.length ? s.y + s.h * 0.40 : s.y + s.h * 0.52;
      c.fillText(ellipsize(c, an1, s.w - 26), cx, anY);
      /* 후보는 넣었을 때만 표시 — 없으면 그냥 공란 */
      if (candsA.length) {
        c.font = fontSmall(9.5); c.fillStyle = p.gold;
        c.fillText(t('screen.candidates'), cx, s.y + s.h * 0.58);
        var candTxt = candsA.join('  ·  ');
        c.font = fontSmall(11);
        var clines = wrapLines(c, candTxt, s.w - 34, 2);
        c.fillStyle = 'rgba(245,240,255,0.94)';
        for (var ci = 0; ci < clines.length; ci++) {
          c.fillText(clines[ci], cx, s.y + s.h * 0.71 + ci * 15);
        }
      }
      c.restore();
      return;
    }
    var kind = screenKind();
    /* ② 이미지 슬라이드 */
    if (kind === 'slides') {
      var arr = screenCfg().slides || [];
      var idx = currentSlideIndex();
      var img = slideImage(arr[idx] || '');
      c.save();
      c.beginPath(); c.rect(s.x, s.y, s.w, s.h); c.clip();
      if (img) {
        var sc = Math.max(s.w / img.naturalWidth, s.h / img.naturalHeight);
        var dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
        c.drawImage(img, s.x + (s.w - dw) / 2, s.y + (s.h - dh) / 2, dw, dh);
      } else {
        c.fillStyle = p.screenText; c.font = fontSmall(12); c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText((idx + 1) + ' / ' + Math.max(1, arr.length) + '  ' + t('screen.slide'), cx, s.y + s.h / 2);
      }
      c.restore();
      if (arr.length) {
        fillRR(c, s.x + s.w - 56, s.y + s.h - 22, 48, 16, 6, 'rgba(10,7,22,0.82)');
        c.fillStyle = '#ffe9a8'; c.font = fontTiny(9); c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText((idx + 1) + ' / ' + arr.length, s.x + s.w - 32, s.y + s.h - 13);
      }
      return;
    }
    /* ③ YouTube */
    if (kind === 'youtube') {
      c.textAlign = 'center'; c.textBaseline = 'middle';
      var cy = s.y + s.h * 0.40;
      c.fillStyle = '#ff3d3d'; c.beginPath(); c.arc(cx, cy, 19, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(cx - 6, cy - 9); c.lineTo(cx + 10, cy); c.lineTo(cx - 6, cy + 9); c.closePath(); c.fill();
      c.fillStyle = p.screenText; c.font = fontPx(14, 700);
      c.fillText('YouTube', cx, s.y + s.h * 0.67);
      c.fillStyle = 'rgba(245,240,255,0.82)'; c.font = fontSmall(10);
      c.fillText(forStageView ? t('screen.youtubeStage') : t('screen.youtubeMap'), cx, s.y + s.h * 0.83);
      return;
    }
    /* ④ Google Slides */
    if (kind === 'gsheet') {
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = '#fbbc04'; fillRR(c, cx - 22, s.y + s.h * 0.40 - 20, 44, 40, 6, '#fbbc04');
      c.fillStyle = '#fff'; fillRR(c, cx - 14, s.y + s.h * 0.40 - 12, 28, 24, 3, '#ffffff');
      c.fillStyle = '#fbbc04'; c.fillRect(cx - 10, s.y + s.h * 0.40 - 4, 20, 3); c.fillRect(cx - 10, s.y + s.h * 0.40 + 3, 14, 3);
      c.fillStyle = p.screenText; c.font = fontPx(14, 700);
      c.fillText('Google Slides', cx, s.y + s.h * 0.68);
      c.fillStyle = 'rgba(245,240,255,0.82)'; c.font = fontSmall(10);
      c.fillText(forStageView ? t('screen.gsheetStage') : t('screen.gsheetMap'), cx, s.y + s.h * 0.83);
      return;
    }
    /* ⑤ Discord */
    if (kind === 'discord') {
      c.textAlign = 'center'; c.textBaseline = 'middle';
      fillRR(c, cx - 26, s.y + s.h * 0.40 - 22, 52, 44, 10, '#5865f2');
      c.fillStyle = '#fff'; c.font = fontPx(22, 700); c.fillText('🎧', cx, s.y + s.h * 0.40 + 1);
      c.fillStyle = p.screenText; c.font = fontPx(14, 700);
      c.fillText('Discord', cx, s.y + s.h * 0.68);
      c.fillStyle = 'rgba(245,240,255,0.82)'; c.font = fontSmall(10);
      c.fillText(forStageView ? t('screen.discordStage') : t('screen.discordMap'), cx, s.y + s.h * 0.83);
      return;
    }
    /* ⑥ v2.2 — 기본(메인) 화면: 행사 정보 메인만 표시
       ★ AWARDS NIGHT ★ · 제목 · 부제 · 날짜 · 현재 무대 스크린 문구(있을 때만) — 상 이름·후보·수상자는 절대 표시하지 않음 */
    var mInfo = mainScreenInfo();
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillStyle = p.gold;
    c.font = fontSmall(11);
    c.fillText('★  AWARDS NIGHT  ★', cx, s.y + 20);
    var title = mInfo.title || '';
    var fs = fitSize(c, title, s.w - 28, 700, 24, 13);
    c.font = fontPx(fs, 700);
    c.fillStyle = '#fff7e6';
    c.fillText(ellipsize(c, title, s.w - 28), cx, s.y + 47);
    c.fillStyle = p.gold; c.globalAlpha = 0.7; c.fillRect(s.x + 32, s.y + 56, s.w - 64, 1.5); c.globalAlpha = 1;
    if (mInfo.subtitle) {
      var fs2 = fitSize(c, mInfo.subtitle, s.w - 28, 700, 16, 10);
      c.font = fontPx(fs2, 700);
      c.fillStyle = p.screenText;
      c.fillText(ellipsize(c, mInfo.subtitle, s.w - 28), cx, s.y + 78);
    }
    if (mInfo.date) {
      var fd = fitSize(c, mInfo.date, s.w - 28, 400, 11, 8, 'Galmuri9, Galmuri11, sans-serif');
      c.font = fontSmall(fd);
      c.fillStyle = p.gold;
      c.fillText(ellipsize(c, mInfo.date, s.w - 28), cx, s.y + (mInfo.subtitle ? 100 : 80));
    }
    if (mInfo.line) {
      var fl = fitSize(c, mInfo.line, s.w - 32, 700, 15, 10);
      c.font = fontPx(fl, 700);
      c.fillStyle = '#ffe9a8';
      c.fillText(ellipsize(c, mInfo.line, s.w - 32), cx, s.y + ((mInfo.subtitle && mInfo.date) ? 123 : ((mInfo.subtitle || mInfo.date) ? 106 : 84)));
    }
    if (!mInfo.subtitle && !mInfo.date && !mInfo.line) {
      c.fillStyle = p.gold; c.globalAlpha = 0.6; c.fillRect(cx - 16, s.y + 104, 32, 2); c.globalAlpha = 1;
    }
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
  function drawNameTag(c, name, x, y, mc) {
    name = String(name || '').slice(0, 12);
    c.font = fontPx(13, 700);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    var badgeTxt = mc ? '🎤MC' : '';
    var nameW = Math.min(180, c.measureText(name).width + 18);
    var badgeW = 0;
    if (mc) {
      c.font = fontTiny(9);
      badgeW = Math.round(c.measureText(badgeTxt).width) + 12;
      c.font = fontPx(13, 700);
    }
    var w = nameW + badgeW;
    var bx = x - w / 2;
    fillRR(c, bx, y - 10, w, 20, 8, 'rgba(10,7,22,0.82)');
    strokeRR(c, bx, y - 10, w, 20, 8, 'rgba(242,201,94,0.55)', 1.2);
    c.fillStyle = '#fff6e2';
    c.font = fontPx(13, 700);
    c.fillText(ellipsize(c, name, nameW - 12), bx + nameW / 2, y + 1);
    if (mc) {
      var px = bx + nameW - 1;
      fillRR(c, px, y - 8, badgeW, 16, 6, '#f2c95e');
      c.fillStyle = '#2a1a06'; c.font = fontTiny(9);
      c.fillText(badgeTxt, px + badgeW / 2, y + 1);
    }
  }
  function drawTrophyBadge(c, x, y, tNow) {
    var bob = Math.sin((tNow || 0) / 260) * 2.2;
    c.save();
    c.translate(x, y + bob);
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.arc(0, 1.5, 12, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffd84d'; c.beginPath(); c.arc(0, 0, 10.5, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#b8862c'; c.lineWidth = 1.5; c.stroke();
    /* 미니 트로피 */
    c.fillStyle = '#7a4f06';
    c.beginPath(); c.moveTo(-4.5, -5); c.lineTo(4.5, -5); c.quadraticCurveTo(4, 1.5, 0, 2.2); c.quadraticCurveTo(-4, 1.5, -4.5, -5); c.closePath(); c.fill();
    c.fillRect(-1, 2, 2, 3); c.fillRect(-3.5, 4.5, 7, 1.8);
    c.restore();
  }
  function drawBubble(c, text, x, bottomY, accent, maxW, maxLines) {
    text = String(text || '');
    if (!text) return;
    c.font = fontPx(13, 400);
    var MW = maxW || 230;
    var ML = maxLines || 3;
    var lines = wrapLines(c, text, MW, ML);
    var tw = 0;
    for (var i = 0; i < lines.length; i++) tw = Math.max(tw, c.measureText(lines[i]).width);
    var bw = Math.min(MW + 22, tw + 22);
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
    c.font = fontPx(13, 400);
    for (var k = 0; k < lines.length; k++) {
      c.fillText(lines[k], x, by + 7 + 8.5 + k * 17);
    }
  }
  function bounceOffset(at) {
    if (!at) return 0;
    var t = (Date.now() - at) / 360;
    if (t < 0 || t > 1) return 0;
    return Math.abs(Math.sin(t * Math.PI * 2)) * 6;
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
    if (!drinkState || !drinkState.id || !(Number(drinkState.pct) > 0)) return;   /* v2.1 — 0%/빈 잔은 손에 그리지 않음 */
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
        c.translate(seat.sx, seat.sy - 6 - bounceOffset(p.bounceAt) * 0.6);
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
    c.translate(p.x, p.y - 2 - bounceOffset(p.bounceAt));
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
      c.translate(seat.sx, seat.sy - 6 - bounceOffset(pb.bounceAt) * 0.6); c.rotate(sw0);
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
    c.translate(pb.x, pb.y - 2 - bounceOffset(pb.bounceAt));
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
    var now = Date.now();
    var tNow = lastFrameT || now;
    /* 나 */
    var p = player;
    var myUidNow = myUid();
    if (inVisible(p.x, p.y, vr, 110)) {
      overlayDrawn++;
      var myName = isValidNick(profile.nickname) ? profile.nickname : (nickCache[myUidNow] || t('ticket.guest'));
      var nameY, bubbleBottom;
      if (p.seat) {
        var s = seatById(p.seat);
        nameY = s ? s.sy - 92 : p.y - 86;
        bubbleBottom = nameY - 14;
      } else {
        nameY = p.y - 78;
        bubbleBottom = nameY - 14;
      }
      var myMc = !onlineStatus.joined ? true : isMcUid(myUidNow);
      drawNameTag(c, myName, p.x, nameY, myMc);
      if (p.bubble && now - p.bubbleAt < 6000) drawBubble(c, p.bubble, p.x, bubbleBottom, false);
      if (p.speech && now < p.speechUntil) drawBubble(c, p.speech, p.x, bubbleBottom, true, 280, 4);
      var myKey = myUidNow || 'local';
      if (trophies[myKey]) drawTrophyBadge(c, p.x, nameY - 26, tNow);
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
      drawNameTag(c, pb.nick || '손님', pb.x, ny, isMcUid(pb.uid));
      if (pb.bubble && now - (pb.bubbleRecvAt || pb.bubbleAt) < 6000) drawBubble(c, pb.bubble, pb.x, bb, false);
      if (speechFx[pb.uid] && now < speechFx[pb.uid].until) drawBubble(c, speechFx[pb.uid].text, pb.x, bb, true, 280, 4);
      if (trophies[pb.uid]) drawTrophyBadge(c, pb.x, ny - 26, tNow);
    });
    /* 연단 수상 소감 말풍선 */
    if (podiumSpeech && now < podiumSpeech.until) {
      drawBubble(c, podiumSpeech.text, 480, 268, true, 300, 4);
    }
  }

  function drawTomatoItem(c) {
    c.fillStyle = '#e33b2e'; c.beginPath(); c.arc(0, 0, 9, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ff7a6a'; c.beginPath(); c.arc(-3, -3, 3, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#3c9d4a'; c.fillRect(-4, -11, 8, 3); c.fillRect(-1, -13, 2, 5);
  }
  function drawBouquetItem(c) {
    c.fillStyle = '#ffd1dc'; c.beginPath(); c.arc(-5, -4, 5, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ff7a93'; c.beginPath(); c.arc(4, -4, 5, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff3da'; c.beginPath(); c.arc(0, -9, 5, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#4caf50'; c.beginPath(); c.moveTo(-4, 0); c.lineTo(4, 0); c.lineTo(0, 12); c.closePath(); c.fill();
  }
  function drawProjectiles(c) {
    var now = Date.now();
    for (var i = 0; i < projectiles.length; i++) {
      var pr = projectiles[i];
      var t = clamp((now - pr.t0) / pr.dur, 0, 1);
      var x = pr.x0 + (pr.x1 - pr.x0) * t;
      var y = pr.y0 + (pr.y1 - pr.y0) * t - Math.sin(Math.PI * t) * (pr.arc || 170);
      var rot = t * Math.PI * (pr.item === 'tomato' ? 6 : 2.4);
      c.save(); c.translate(x, y); c.rotate(rot);
      if (pr.item === 'tomato') drawTomatoItem(c); else drawBouquetItem(c);
      c.restore();
    }
    for (var j = 0; j < bursts.length; j++) {
      var b = bursts[j];
      var bt = clamp((now - b.t0) / b.dur, 0, 1);
      var a = 1 - bt;
      c.save(); c.globalAlpha = a;
      if (b.item === 'tomato') {
        ellipse(c, b.x, b.y, 10 + bt * 22, 5 + bt * 9, 'rgba(214,40,30,0.85)');
        ellipse(c, b.x, b.y, 4 + bt * 8, 2 + bt * 4, '#ff6a52');
        for (var k = 0; k < 6; k++) {
          var ang = k * Math.PI / 3 + 0.4;
          var d = 10 + bt * 34;
          ellipse(c, b.x + Math.cos(ang) * d, b.y + Math.sin(ang) * d * 0.6 + bt * bt * 26, 3.4 * a + 1, 2.4 * a + 1, '#e33b2e');
        }
      } else {
        for (var m = 0; m < 9; m++) {
          var ang2 = m * (Math.PI * 2 / 9) + (b.seed || 0) * 0.07;
          var d2 = 8 + bt * 40;
          ellipse(c, b.x + Math.cos(ang2) * d2, b.y + Math.sin(ang2) * d2 * 0.75 + bt * bt * 24, 4.5 * a + 1.5, 2.6 * a + 1, m % 3 === 0 ? '#ffd1dc' : (m % 3 === 1 ? '#ff7a93' : '#fff3da'));
        }
        ellipse(c, b.x, b.y, 6 * a + 1, 4 * a + 1, '#4caf50');
      }
      c.restore();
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
    list.push({ footY: PODIUM_FOOT_Y, draw: function () { drawPodium(c, tNow); } });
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
    /* 꽃·토마토 포물선 비행과 터짐 (v2.0) */
    drawProjectiles(c);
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

  /* ────────────────────────────── 📺 무대 보기 캔버스 (v2.0) ────────────────────────────── */
  var STAGE_VIEW_RECT = { x: 140, y: 0, w: 680, h: 470 };
  function drawStageView(tNow) {
    var cv = dom.stageCanvas, wrap = dom.stageWrap;
    if (!cv || !wrap) return;
    var cw = wrap.clientWidth || 360;
    var ch = Math.round(cw * STAGE_VIEW_RECT.h / STAGE_VIEW_RECT.w);
    var d2 = Math.min(window.devicePixelRatio || 1, 2);
    if (stageViewSize.w !== cw || stageViewSize.dpr !== d2) {
      cv.width = Math.round(cw * d2); cv.height = Math.round(ch * d2);
      cv.style.height = ch + 'px';
      stageViewSize = { w: cw, h: ch, dpr: d2 };
    }
    if (Math.abs((cv.clientHeight || ch) - ch) > 1) { cv.style.height = ch + 'px'; stageViewSize.h = ch; }
    var c = cv.getContext('2d', { willReadFrequently: true });
    if (!c) return;
    var sc = (cv.width / STAGE_VIEW_RECT.w);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = pal.bg; c.fillRect(0, 0, cv.width, cv.height);
    c.setTransform(sc, 0, 0, sc, -STAGE_VIEW_RECT.x * sc, -STAGE_VIEW_RECT.y * sc);
    c.imageSmoothingEnabled = false;
    if (groundCanvas) {
      c.drawImage(groundCanvas, STAGE_VIEW_RECT.x, STAGE_VIEW_RECT.y, STAGE_VIEW_RECT.w, STAGE_VIEW_RECT.h,
        STAGE_VIEW_RECT.x, STAGE_VIEW_RECT.y, STAGE_VIEW_RECT.w, STAGE_VIEW_RECT.h);
    }
    drawStageDynamic(c, tNow);
    drawPodium(c, tNow);
    drawConfetti(c);
    drawSpotlights(c, tNow);
    drawProjectiles(c);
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
    if (!stageViewOpen) {
      if (keys.left) ix -= 1;
      if (keys.right) ix += 1;
      if (keys.up) iy -= 1;
      if (keys.down) iy += 1;
      /* 모바일 가상 조이스틱 (아날로그 · 8방향 자유 이동) */
      if (joystick.active && (joystick.vecX || joystick.vecY)) {
        var jl = Math.sqrt(joystick.vecX * joystick.vecX + joystick.vecY * joystick.vecY);
        if (jl >= 0.18) { ix += joystick.vecX; iy += joystick.vecY; }
      }
    }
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
          nextLabel = t(bestH.ctxKey);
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
    /* v2.0 — 좌석에 앉아 있으면 [📺 무대 보기] 버튼 노출 (모든 좌석) */
    if (dom.stageViewBtn) dom.stageViewBtn.classList.toggle('hidden', !(currentScreen === 'map' && !modalOpen && !!player.seat));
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
    /* 1) 대형 스크린 클릭 → 다음 부문 두구두구 발표 (방장·MC 전용) */
    if (wx >= SCREEN_RECT.x - 8 && wx <= SCREEN_RECT.x + SCREEN_RECT.w + 8 && wy >= SCREEN_RECT.y - 8 && wy <= SCREEN_RECT.y + SCREEN_RECT.h + 8) {
      if (!amIMc()) { showToast(t('screen.onlyMc')); return; }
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

  /* v2.3 — 테마는 기본(로열 골드) 단일 고정.
     다른 테마 값이 들어와도(예전 저장값·백업·외부 호출) 항상 기본 테마로만 렌더한다. */
  function setTheme() {
    themeId = DEFAULT_THEME;
    pal = PALETTES[DEFAULT_THEME];
    document.documentElement.setAttribute('data-theme', DEFAULT_THEME);
    hidePops();
    return themeId;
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
    tip(dom.lobbyLangBtn, 'hud.lang');
    tip(dom.langBtn, 'hud.lang');
    tip(dom.onlineBtn, 'hud.online'); tip(dom.ticketBtn, 'hud.ticket'); tip(dom.adminBtn, 'hud.admin');
    tip(dom.giveBtn, 'hud.give');
    updateSfxBtn();
    updateBgmBtn();
    tip(dom.chatToggleBtn, 'chat.toggle'); tip(dom.quickToggleBtn, 'chat.quickToggle');
    tip(dom.stageViewBtn, 'stageView.title'); tip(dom.joyToggle, 'joy.toggle');
    updateAllMetaUI();
    updateDrinkDock();
    ctxPillKey = '__force__';
    updateCtxPill();
    renderPops();
    renderChatPanel();
    syncDockHeight();
  }
  function renderPops() {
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
    var btn = pop === dom.langPop ? (currentScreen === 'lobby' ? dom.lobbyLangBtn : dom.langBtn) : null;
    if (btn) btn.setAttribute('aria-expanded', 'true');
  }
  function hidePops() {
    [dom.langPop].forEach(function (p) { if (p) p.classList.add('hidden'); });
    [dom.lobbyLangBtn, dom.langBtn].forEach(function (b) { if (b) b.setAttribute('aria-expanded', 'false'); });
  }
  function togglePop(pop) {
    if (!pop) return;
    if (pop.classList.contains('hidden')) showPop(pop); else hidePops();
  }

  /* ────────────────────────────── v2.0 UI 도우미: 조이스틱 · 도크 높이 · 반응 바 ────────────────────────────── */
  function mobileLike() {
    try { if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return true; } catch (e) {}
    return (window.innerWidth || 390) <= 900;
  }
  function applyJoystickVisibility() {
    if (!dom.joyWrap) return;
    var show = mobileLike() || joystick.force;
    dom.joyWrap.classList.toggle('hidden', !show);
    var stored = lsGet(JOY_LS, null);
    if (stored === 'off') joystick.on = false;
    else if (stored === 'on') joystick.on = true;
    dom.joyWrap.classList.toggle('joy-on', show && joystick.on);
    document.body.classList.toggle('has-joy', !!(show && joystick.on));
    if (dom.joyToggle) {
      dom.joyToggle.setAttribute('aria-pressed', joystick.on ? 'true' : 'false');
      dom.joyToggle.classList.toggle('off', !joystick.on);
    }
    if (!show) endJoystick();
  }
  function endJoystick() {
    joystick.active = false; joystick.pid = null; joystick.vecX = 0; joystick.vecY = 0;
    if (dom.joyBase) dom.joyBase.classList.remove('active');
    if (dom.joyKnob) dom.joyKnob.style.transform = 'translate(0px,0px)';
  }
  function bindJoystick() {
    var base = dom.joyBase, knob = dom.joyKnob;
    if (!base || !knob) return;
    var R = 38;
    function setFromEvent(e) {
      var rect = base.getBoundingClientRect();
      var cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
      var dx = e.clientX - cx, dy = e.clientY - cy;
      var len = Math.sqrt(dx * dx + dy * dy);
      if (len > R) { dx = dx / len * R; dy = dy / len * R; len = R; }
      knob.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
      joystick.vecX = dx / R; joystick.vecY = dy / R;
    }
    base.addEventListener('pointerdown', function (e) {
      if (!dom.joyWrap.classList.contains('joy-on')) return;
      e.preventDefault(); e.stopPropagation();
      joystick.active = true; joystick.pid = e.pointerId;
      try { base.setPointerCapture(e.pointerId); } catch (err) {}
      base.classList.add('active');
      setFromEvent(e);
    });
    base.addEventListener('pointermove', function (e) {
      if (!joystick.active || e.pointerId !== joystick.pid) return;
      e.preventDefault();
      setFromEvent(e);
    });
    function end(e) {
      if (e && joystick.pid != null && e.pointerId !== joystick.pid) return;
      endJoystick();
    }
    base.addEventListener('pointerup', end);
    base.addEventListener('pointercancel', end);
    base.addEventListener('lostpointercapture', function () { if (joystick.active) endJoystick(); });
    if (dom.joyToggle) dom.joyToggle.addEventListener('click', function (e) {
      e.stopPropagation();
      joystick.on = !joystick.on;
      lsSet(JOY_LS, joystick.on ? 'on' : 'off');
      if (!joystick.on) endJoystick();
      applyJoystickVisibility();
      showToast(joystick.on ? t('joy.on') : t('joy.off'), 1800);
    });
  }
  function syncDockHeight() {
    if (!dom.hudBottom) return;
    var h = dom.hudBottom.getBoundingClientRect().height || 0;
    if (document.body.classList.contains('stage-view-open')) h = 0;
    document.documentElement.style.setProperty('--dock-h', Math.round(h) + 'px');
  }
  function buildReactionButtons() {
    var html = REACTIONS.map(function (r, i) {
      return '<button type="button" class="react-btn" data-react-idx="' + i + '" title="' + esc(r.emoji + ' ' + r.text) + '" aria-label="' + esc(r.emoji + ' ' + r.text) + '"><span class="rb-emoji" aria-hidden="true">' + r.emoji + '</span><span class="rb-text">' + esc(r.text) + '</span></button>';
    }).join('');
    if (dom.reactionBar) dom.reactionBar.innerHTML = html;
    if (dom.svReactionBar) dom.svReactionBar.innerHTML = html;
  }

  /* ────────────────────────────── 화면 전환 ────────────────────────────── */
  function updateAllMetaUI() {
    if (!meta) return;
    if (dom.lobbyTitle) dom.lobbyTitle.textContent = meta.title;
    if (dom.lobbySubtitle) dom.lobbySubtitle.textContent = meta.subtitle;
    if (dom.hudTitle) dom.hudTitle.textContent = meta.title;
    if (dom.hudNow) dom.hudNow.textContent = hudNowText();
    document.title = (meta.title || '온라인 시상식') + ' · 온라인 시상식 무대';
    updateMcUi();
    if (stageViewOpen) refreshStageView();
    syncBgmBar();                       /* v2.1 — 유튜브 설정 변경 시 미니 BGM 바도 즉시 반영 */
  }
  function enterMap() {
    currentScreen = 'map';
    dom.screenLobby.classList.add('hidden');
    dom.screenMap.classList.remove('hidden');
    hidePops();
    resizeMapCanvas();
    computeCamera();
    updateAllMetaUI();
    syncDockHeight();
    applyJoystickVisibility();
    if (window.AwardsOnline && window.AwardsOnline.refreshMe) window.AwardsOnline.refreshMe();
    ctxPillKey = '__force__';
    updateCtxPill();
    syncBgmBar();
  }
  function backToLobby() {
    currentScreen = 'lobby';
    dom.screenMap.classList.add('hidden');
    dom.screenLobby.classList.remove('hidden');
    hidePops();
    syncBgmBar();
  }

  /* ══════════════════════════════════════════════════════════════════════
     모달 시스템
     ══════════════════════════════════════════════════════════════════════ */
  var MODAL_WIDTH = { avatar: 'wide', ticket: '', drink: '', gift: 'narrow', photo: 'wide', guestbook: '', admin: 'xwide', online: '', giveAward: '', screenCtl: '', video: 'wide' };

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
    else if (k === 'giveAward') renderGiveAwardModal();
    else if (k === 'screenCtl') renderScreenCtlModal();
    else if (k === 'video') renderVideoModal();
  }
  function closeModal() {
    var k = modalState.open;
    modalState.open = null;
    dom.modalRoot.classList.add('hidden');
    dom.modalRoot.setAttribute('aria-hidden', 'true');
    dom.modalPanel.innerHTML = '';
    dom.modalPanel.className = 'modal-panel';
    if (k === 'admin') { modalState.editingAwardId = null; modalState.deleteConfirmId = null; modalState.resetConfirm = false; modalState.adminGiftDraft = null; modalState.adminScreenDraft = null; }
    if (k === 'guestbook') modalState.gbSig = '';
    if (k === 'avatar') modalState.avatar = null;
    if (k === 'giveAward') modalState.giveDraft = null;
    if (k === 'video') { videoModalOpen = false; syncBgmBar(); if (stageViewOpen) refreshStageView(); }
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
      { id: 'screen', key: 'admin.tab.screen' },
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
        if (modalState.adminTab !== 'screen') modalState.adminScreenDraft = null;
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
    else if (tab === 'screen') renderAdminScreen(body);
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
    html += '<p class="admin-note">' + esc(t('admin.awards.orderNote')) + '</p>';
    html += '<div id="awardList">';
    if (!meta.awards.length) {
      html += '<div class="award-empty">' + esc(t('admin.awards.empty')) + '</div>';
    } else {
      meta.awards.forEach(function (a, idx) {
        var cur = idx === (meta.currentAward || 0);
        var confirming = modalState.deleteConfirmId === a.id;
        html += '<div class="award-row' + (cur ? ' current' : '') + '" data-award-id="' + esc(a.id) + '">';
        html += '<div class="award-info">';
        html += '<div class="award-name"><span class="award-order">' + (idx + 1) + '</span>' + (cur ? '📣 ' : '') + esc(a.name || '(이름 없음)') + '</div>';
        if (a.candidates && a.candidates.length) html += '<div class="award-cands">' + esc(t('screen.candidates')) + ' ' + esc(a.candidates.join(' · ')) + '</div>';
        if (a.comment) html += '<div class="award-comment">' + esc(a.comment) + '</div>';
        html += '</div>';
        html += '<div class="award-acts">';
        html += '<button type="button" class="btn sm ghost award-move" data-award-act="up" data-id="' + esc(a.id) + '" aria-label="' + esc(t('admin.awards.moveUp')) + '" title="' + esc(t('admin.awards.moveUp')) + '"' + (idx === 0 ? ' disabled' : '') + '>▲</button>';
        html += '<button type="button" class="btn sm ghost award-move" data-award-act="down" data-id="' + esc(a.id) + '" aria-label="' + esc(t('admin.awards.moveDown')) + '" title="' + esc(t('admin.awards.moveDown')) + '"' + (idx === meta.awards.length - 1 ? ' disabled' : '') + '>▼</button>';
        html += '<button type="button" class="btn sm primary" data-award-act="announce" data-idx="' + idx + '">' + esc(t('admin.awards.announce')) + '</button>';
        html += '<button type="button" class="btn sm ghost" data-award-act="edit" data-id="' + esc(a.id) + '">' + esc(t('admin.awards.edit')) + '</button>';
        html += '<button type="button" class="btn sm danger" data-award-act="delete" data-id="' + esc(a.id) + '">' + esc(confirming ? t('admin.awards.confirmDel') : t('admin.awards.delete')) + '</button>';
        html += '</div></div>';
      });
    }
    html += '</div>';
    /* 편집/추가 폼 — v2.1: 부문명 · 후보(선택, 쉼표/줄바꿈 구분) · 한 줄 코멘트(선택) */
    html += '<div class="award-form">';
    html += '<p class="form-title">' + esc(t(editing ? 'admin.awards.formTitleEdit' : 'admin.awards.formTitleAdd')) + '</p>';
    html += '<div class="field"><label for="awName">' + esc(t('admin.awards.name')) + '</label><input id="awName" class="input" type="text" maxlength="60" autocomplete="off" value="' + esc(editing ? editing.name : '') + '"></div>';
    html += '<div class="field"><label for="awCands">' + esc(t('admin.awards.candidates')) + '</label><textarea id="awCands" class="input textarea" rows="2" maxlength="400" placeholder="' + esc(t('admin.awards.candidatesPh')) + '">' + esc(editing ? (editing.candidates || []).join(', ') : '') + '</textarea></div>';
    html += '<div class="field"><label for="awComment">' + esc(t('admin.awards.comment')) + '</label><input id="awComment" class="input" type="text" maxlength="120" autocomplete="off" value="' + esc(editing ? editing.comment : '') + '"></div>';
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
        } else if (act === 'up' || act === 'down') {
          moveAward(btn.getAttribute('data-id'), act === 'up' ? -1 : 1);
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
      var cands = parseCandidates($('awCands').value || '');
      var comment = ($('awComment').value || '').trim().slice(0, 120);
      if (modalState.editingAwardId) {
        var found = null, foundIdx = -1;
        for (var i = 0; i < meta.awards.length; i++) if (meta.awards[i].id === modalState.editingAwardId) { found = meta.awards[i]; foundIdx = i; }
        if (found) {
          found.name = name.slice(0, 60); found.candidates = cands; found.comment = comment;
          if (meta.announce && meta.announce.index === foundIdx) { meta.announce.name = found.name; meta.announce.candidates = cands.slice(); }
          modalState.editingAwardId = null;
          commitMeta({ silentAdmin: true });
          showToast(t('admin.awards.updated'));
        }
      } else {
        var newAward = { id: 'a-' + Date.now().toString(36) + uidShort(), name: name.slice(0, 60), winner: '', comment: comment, candidates: cands };
        meta.awards.push(newAward);
        commitMeta({ silentAdmin: true });
        showToast(t('admin.awards.added'));
      }
      modalState.deleteConfirmId = null;
      renderAdminBody();
    });
    var cancelBtn = $('awCancelEdit');
    if (cancelBtn) cancelBtn.addEventListener('click', function () { modalState.editingAwardId = null; renderAdminBody(); });
  }
  /* v2.1 — ▲/▼ 순서 변경: 목록 순서가 곧 발표 순서 (commitMeta 로 온라인 동기화) */
  function moveAward(id, dir) {
    var i = -1;
    for (var k = 0; k < meta.awards.length; k++) if (meta.awards[k].id === id) { i = k; break; }
    var j = i + (dir < 0 ? -1 : 1);
    if (i < 0 || j < 0 || j >= meta.awards.length) return false;
    var tmp = meta.awards[i]; meta.awards[i] = meta.awards[j]; meta.awards[j] = tmp;
    /* 지금 발표/수상 중인 부문을 가리키는 인덱스도 같이 따라가게 보정 */
    if (meta.currentAward === i) meta.currentAward = j; else if (meta.currentAward === j) meta.currentAward = i;
    if (meta.cursor === i) meta.cursor = j; else if (meta.cursor === j) meta.cursor = i;
    if (meta.announce) { if (meta.announce.index === i) meta.announce.index = j; else if (meta.announce.index === j) meta.announce.index = i; }
    modalState.deleteConfirmId = null;
    commitMeta({ silentAdmin: true });
    showToast(t('admin.awards.moved'));
    renderAdminBody();
    return true;
  }
  function deleteAward(id) {
    var idx = -1;
    for (var i = 0; i < meta.awards.length; i++) if (meta.awards[i].id === id) idx = i;
    if (idx < 0) return;
    meta.awards.splice(idx, 1);
    if (meta.announce && meta.announce.index === idx) meta.announce = null;
    else if (meta.announce && meta.announce.index > idx) meta.announce.index--;
    if (typeof meta.cursor === 'number' && meta.cursor >= 0) {
      if (meta.cursor === idx) meta.cursor = -1;
      else if (meta.cursor > idx) meta.cursor--;
    }
    if (meta.awards.length) {
      meta.currentAward = clamp(meta.currentAward || 0, 0, meta.awards.length - 1);
    } else {
      meta.currentAward = 0;
      meta.cursor = -1;
      meta.announce = null;
    }
    if (!meta.result && !meta.announce) meta.screenMode = 'main';
    modalState.deleteConfirmId = null;
    modalState.editingAwardId = null;
    commitMeta({ silentAdmin: true });
    showToast(t('admin.awards.deleted'));
    renderAdminBody();
  }
  /* v2.0 — ⚙️ 관리 → 무대 스크린 탭 (YouTube · Google Slides · 이미지 슬라이드 · Discord) */
  function renderAdminScreen(body) {
    if (!modalState.adminScreenDraft) {
      var cur = meta.screen || normScreen(null);
      modalState.adminScreenDraft = {
        kind: cur.kind || 'title',
        youtubeUrl: cur.youtubeUrl || '',
        youtubeId: cur.youtubeId || '',
        gsheetUrl: cur.gsheetUrl || '',
        discordUrl: cur.discordUrl || '',
        slides: (cur.slides || []).slice(0, SLIDE_MAX),
        slideIndex: cur.slideIndex || 0
      };
    }
    var d = modalState.adminScreenDraft;
    var kinds = [
      { id: 'title', key: 'admin.screen.kind.title' },
      { id: 'youtube', key: 'admin.screen.kind.youtube' },
      { id: 'gsheet', key: 'admin.screen.kind.gsheet' },
      { id: 'slides', key: 'admin.screen.kind.slides' },
      { id: 'discord', key: 'admin.screen.kind.discord' }
    ];
    var html = '<p class="admin-note">' + esc(t('admin.screen.intro')) + '</p>';
    html += '<div class="chip-row screen-kinds" role="tablist" aria-label="' + esc(t('admin.tab.screen')) + '">';
    kinds.forEach(function (k) {
      html += '<button type="button" class="chip' + (d.kind === k.id ? ' active' : '') + '" data-screen-kind="' + k.id + '" role="tab" aria-selected="' + (d.kind === k.id) + '">' + esc(t(k.key)) + '</button>';
    });
    html += '</div>';
    html += '<div id="scBody"></div>';
    html += '<button type="button" class="btn primary" id="scSave" style="margin-top:10px">' + esc(t('admin.screen.save')) + '</button>';
    body.innerHTML = html;
    body.querySelectorAll('[data-screen-kind]').forEach(function (b) {
      b.addEventListener('click', function () {
        d.kind = b.getAttribute('data-screen-kind');
        renderAdminBody();
      });
    });
    var scBody = $('scBody');
    if (d.kind === 'title') {
      scBody.innerHTML = '<p class="admin-note">' + esc(t('admin.screen.titleNote')) + '</p>';
    } else if (d.kind === 'youtube') {
      var yid = parseYouTubeId(d.youtubeUrl);
      scBody.innerHTML =
        '<div class="field"><label for="scYtUrl">' + esc(t('admin.screen.ytLabel')) + '</label><input id="scYtUrl" class="input" type="text" maxlength="300" autocomplete="off" spellcheck="false" placeholder="' + esc(t('admin.screen.ytPh')) + '" value="' + esc(d.youtubeUrl) + '"></div>' +
        '<p class="admin-note" id="scYtHint">' + esc(yid ? t('admin.screen.ytOk', { id: yid }) : t('admin.screen.ytHint')) + '</p>' +
        '<p class="admin-note">' + esc(t('admin.screen.ytNote')) + '</p>';
      var ytInp = $('scYtUrl');
      ytInp.addEventListener('input', function () {
        d.youtubeUrl = ytInp.value; d.youtubeId = parseYouTubeId(ytInp.value);
        var h = $('scYtHint');
        if (h) h.textContent = d.youtubeId ? t('admin.screen.ytOk', { id: d.youtubeId }) : t('admin.screen.ytHint');
      });
    } else if (d.kind === 'gsheet') {
      var gsNorm = parseGSheetEmbed(d.gsheetUrl);
      scBody.innerHTML =
        '<div class="field"><label for="scGsUrl">' + esc(t('admin.screen.gsLabel')) + '</label><input id="scGsUrl" class="input" type="text" maxlength="400" autocomplete="off" spellcheck="false" placeholder="' + esc(t('admin.screen.gsPh')) + '" value="' + esc(d.gsheetUrl) + '"></div>' +
        '<p class="admin-note" id="scGsHint">' + esc(gsNorm ? gsNorm : t('admin.screen.gsNote')) + '</p>';
      var gsInp = $('scGsUrl');
      gsInp.addEventListener('input', function () {
        d.gsheetUrl = gsInp.value;
        var n = parseGSheetEmbed(gsInp.value);
        var h = $('scGsHint'); if (h) h.textContent = n ? n : t('admin.screen.gsNote');
      });
    } else if (d.kind === 'slides') {
      scBody.innerHTML =
        '<div class="field"><label>' + esc(t('admin.screen.slLabel')) + '</label>' +
        '<div class="form-actions"><label class="btn sm" for="scSlideFiles">' + esc(t('admin.screen.slUpload')) + '</label><input id="scSlideFiles" class="visually-hidden" type="file" accept="image/*" multiple></div>' +
        '<div class="slide-thumbs" id="scSlideThumbs"></div>' +
        '<p class="admin-note">' + esc(t('admin.screen.slNote')) + '</p></div>';
      renderSlideThumbs();
      $('scSlideFiles').addEventListener('change', function (e) {
        var files = Array.prototype.slice.call((e.target.files || []));
        e.target.value = '';
        if (!files.length) return;
        var idx = 0;
        function nextFile() {
          if (idx >= files.length) { renderSlideThumbs(); return; }
          if (d.slides.length >= SLIDE_MAX) { showToast(t('admin.screen.slLimit')); return; }
          var file = files[idx++];
          if (!/^image\//.test(file.type || '')) { nextFile(); return; }
          compressSlideFile(file).then(function (res) {
            if (!res) { showToast(t('admin.screen.slTooBig')); }
            else if (d.slides.length < SLIDE_MAX) { d.slides.push(res); }
            renderSlideThumbs();
            nextFile();
          });
        }
        nextFile();
      });
    } else if (d.kind === 'discord') {
      var dBad = d.discordUrl && !parseDiscordUrl(d.discordUrl);
      scBody.innerHTML =
        '<div class="field"><label for="scDiscUrl">' + esc(t('admin.screen.dcLabel')) + '</label><input id="scDiscUrl" class="input" type="text" maxlength="300" autocomplete="off" spellcheck="false" placeholder="' + esc(t('admin.screen.dcPh')) + '" value="' + esc(d.discordUrl) + '"></div>' +
        '<p class="admin-note" id="scDiscHint"' + (dBad ? ' style="color:#ffc0c8"' : '') + '>' + esc(dBad ? t('admin.screen.dcBad') : t('admin.screen.dcNote')) + '</p>' +
        (parseDiscordUrl(d.discordUrl) ? '<a class="btn sm" href="' + esc(parseDiscordUrl(d.discordUrl)) + '" target="_blank" rel="noopener noreferrer">🎧 ' + esc(t('stageView.discordOpen')) + '</a>' : '');
      var dcInp = $('scDiscUrl');
      dcInp.addEventListener('input', function () {
        d.discordUrl = dcInp.value;
        var ok = !!parseDiscordUrl(dcInp.value);
        var h = $('scDiscHint');
        if (h) { h.textContent = ok ? t('admin.screen.dcNote') : (dcInp.value ? t('admin.screen.dcBad') : t('admin.screen.dcNote')); h.style.color = (!ok && dcInp.value) ? '#ffc0c8' : ''; }
      });
    }
    function renderSlideThumbs() {
      var box = $('scSlideThumbs');
      if (!box) return;
      if (!d.slides.length) { box.innerHTML = '<div class="gift-img-none">' + esc(t('admin.screen.slEmpty')) + '</div>'; return; }
      box.innerHTML = '';
      d.slides.forEach(function (src, i) {
        var cell = document.createElement('div');
        cell.className = 'slide-thumb';
        cell.setAttribute('data-slide-thumb', String(i));
        var im = document.createElement('img'); im.src = src; im.alt = t('stageView.slideAlt', { n: i + 1 });
        var num = document.createElement('span'); num.className = 'slide-thumb-num'; num.textContent = String(i + 1);
        var rm = document.createElement('button'); rm.type = 'button'; rm.className = 'slide-thumb-x'; rm.setAttribute('data-slide-remove', String(i)); rm.setAttribute('aria-label', t('admin.screen.slRemove')); rm.textContent = '✕';
        cell.appendChild(im); cell.appendChild(num); cell.appendChild(rm);
        box.appendChild(cell);
      });
      box.querySelectorAll('[data-slide-remove]').forEach(function (b) {
        b.addEventListener('click', function () {
          var i = Number(b.getAttribute('data-slide-remove'));
          if (i >= 0 && i < d.slides.length) { d.slides.splice(i, 1); renderSlideThumbs(); }
        });
      });
    }
    $('scSave').addEventListener('click', function () {
      var kind = d.kind;
      var sc = { kind: kind, youtubeUrl: '', youtubeId: '', gsheetUrl: '', discordUrl: '', slides: [], slideIndex: 0 };
      if (kind === 'youtube') {
        var yid = parseYouTubeId(d.youtubeUrl);
        if (!yid) { showToast(t('admin.screen.ytBad')); try { $('scYtUrl').focus(); } catch (e) {} return; }
        sc.youtubeUrl = String(d.youtubeUrl || '').trim().slice(0, 300);
        sc.youtubeId = yid;
      } else if (kind === 'gsheet') {
        var gs = parseGSheetEmbed(d.gsheetUrl);
        if (!gs) { showToast(t('admin.screen.gsBad')); try { $('scGsUrl').focus(); } catch (e) {} return; }
        sc.gsheetUrl = gs;
      } else if (kind === 'slides') {
        if (!d.slides.length) { showToast(t('admin.screen.slidesNeed')); return; }
        sc.slides = d.slides.slice(0, SLIDE_MAX);
        sc.slideIndex = clamp(Number(d.slideIndex) || 0, 0, sc.slides.length - 1);
      } else if (kind === 'discord') {
        var du = parseDiscordUrl(d.discordUrl);
        if (!du) { showToast(t('admin.screen.dcBad')); try { $('scDiscUrl').focus(); } catch (e) {} return; }
        sc.discordUrl = du;
      }
      meta.screen = sc;
      meta.result = null;                /* v2.1 — 새로 저장한 스크린이 바로 보이도록 고정된 수상 결과 해제 */
      meta.announce = null;              /* 이전 두구두구 발표 화면도 해제 */
      bgm.closed = false;                /* 미니 BGM 바 닫아둔 상태도 다시 열림 */
      commitMeta({ silentAdmin: true });
      modalState.adminScreenDraft = null;
      showToast(t('admin.screen.saved'));
      refreshStageView();
      renderAdminBody();
    });
  }
  function compressSlideFile(file) {
    function tryOne(maxDim, q) {
      return compressImageFile(file, maxDim, q).then(function (u) {
        if (!u) return null;
        if (u.length <= 950000) return u;
        return null;
      });
    }
    return tryOne(1280, 0.84).then(function (u) {
      if (u) return u;
      return tryOne(1024, 0.78);
    }).then(function (u) {
      if (u) return u;
      return tryOne(820, 0.7);
    });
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
    /* v2.2 — 내장 BGM 출처 크레딧 (관리 하단 작은 줄) */
    html += '<p class="admin-note admin-credit" id="adminBgmCredit">🎵 ' + esc(t('credit.bgmLabel')) + ': <a href="https://youtu.be/Zg9N0aG4MNc" target="_blank" rel="noopener noreferrer">Soon\'s BGM (길순의 방송BGM)</a> · ' + esc(t('credit.bgmTitle')) + '</p>';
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
      /* v2.3 — 백업에 담긴 theme 값은 무시하고 항상 기본 테마 고정 */
      setTheme();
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
    html += '<p class="admin-note hidden" id="onlineMcNote">' + esc(t('mc.note')) + '</p>';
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
    var membersEl = $('onlineMembers');
    if (membersEl) {
      membersEl.addEventListener('click', function (e) {
        var b = e.target.closest('[data-mc-toggle]');
        if (b) toggleMc(b.getAttribute('data-mc-toggle'));
      });
    }
    onlineModalSig = '';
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
        var mcUids = (meta && meta.mcUids) ? meta.mcUids.slice() : [];
        var isHostNow = !!(st.isOwner && st.uid && st.owner === st.uid);
        var msig = JSON.stringify([st.uid, st.owner, isHostNow, st.isOwner, profile.nickname || '', (st.peers || []).map(function (p) { return [p.uid, p.nick]; }), mcUids]);
        if (ul.getAttribute('data-sig') !== msig) {
          ul.setAttribute('data-sig', msig);
          ul.innerHTML = '';
          var selfLi = document.createElement('li');
          selfLi.className = 'online-member';
          var d0 = document.createElement('span'); d0.className = 'dot';
          var n0 = document.createElement('span'); n0.className = 'nm'; n0.textContent = profile.nickname || t('ticket.guest');
          var t0 = document.createElement('span'); t0.className = 'online-tag me'; t0.textContent = t('online.you');
          selfLi.appendChild(d0); selfLi.appendChild(n0); selfLi.appendChild(t0);
          if (st.owner === st.uid && st.uid) {
            var th = document.createElement('span'); th.className = 'online-tag'; th.textContent = t('online.host'); selfLi.appendChild(th);
            var tm = document.createElement('span'); tm.className = 'online-tag mc'; tm.textContent = '🎤 MC'; selfLi.appendChild(tm);
          } else if (mcUids.indexOf(st.uid) >= 0) {
            var tm2 = document.createElement('span'); tm2.className = 'online-tag mc'; tm2.textContent = '🎤 MC'; selfLi.appendChild(tm2);
          }
          ul.appendChild(selfLi);
          (st.peers || []).forEach(function (p) {
            var li = document.createElement('li'); li.className = 'online-member';
            var dd = document.createElement('span'); dd.className = 'dot';
            var nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = p.nick || '손님';
            li.appendChild(dd); li.appendChild(nm);
            if (st.owner && p.uid === st.owner) { var tg = document.createElement('span'); tg.className = 'online-tag'; tg.textContent = t('online.host'); li.appendChild(tg); }
            if (mcUids.indexOf(p.uid) >= 0) { var tgm = document.createElement('span'); tgm.className = 'online-tag mc'; tgm.textContent = '🎤 MC'; li.appendChild(tgm); }
            if (isHostNow && p.uid !== st.owner) {
              var btn = document.createElement('button');
              btn.type = 'button'; btn.className = 'btn sm online-mc-btn';
              btn.setAttribute('data-mc-toggle', p.uid);
              btn.textContent = mcUids.indexOf(p.uid) >= 0 ? t('mc.revoke') : t('mc.grant');
              li.appendChild(btn);
            }
            ul.appendChild(li);
          });
          if (!(st.peers && st.peers.length)) {
            var empty = document.createElement('li'); empty.className = 'online-empty'; empty.textContent = t('online.emptyPeers');
            ul.appendChild(empty);
          }
        }
        var mcNote = $('onlineMcNote');
        if (mcNote) mcNote.classList.toggle('hidden', !isHostNow);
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
  function normPeerDrink(d) {
    if (!d || typeof d !== 'object') return null;
    var pct = Number(d.pct);
    if (!DRINK_MAP[d.id] || !(pct > 0)) return null;     /* v2.1 — 0% 또는 빈 값은 컵 없음으로 정규화 */
    return { id: d.id, pct: pct };
  }
  function onPeersUpdate(list) {
    var byUid = {};
    peers.forEach(function (p) { byUid[p.uid] = p; });
    var next = [];
    (list || []).forEach(function (p) {
      var old = byUid[p.uid];
      if (old) {
        old.tx = Number(p.x) || old.tx; old.ty = Number(p.y) || old.ty;
        /* v2.1 — 빈값·기본값 닉네임이 기존 유효 닉네임을 덮어쓰지 못하게 (uid 캐시 유지) */
        old.nick = rememberNick(p.uid, p.nick) || old.nick || '손님';
        old.avatar = SPRITE_MAP[p.avatar] ? p.avatar : 'nekonin001';
        old.payloadDir = p.dir; old.seat = p.seat || ''; old.drink = normPeerDrink(p.drink);
        /* 말풍선은 로컬 수신 시각 기준으로 6초 표시 (기기 시계 오차 무관)
           v2.5 — 방금 감정표현 fx 로 띄운 말풍선을, 상대의 presence 갱신(최대 2초 스로틀)이 아직
           닿기 전에 도착한 빈/옛 presence 스냅샷이 지우지 않게 2.5초 보호한다. */
        var incomingBubble = p.bubble || '';
        var bubbleAge = Date.now() - (old.bubbleRecvAt || 0);
        var keepFxBubble = (incomingBubble === '' && old.bubble && bubbleAge < 2500);
        if (!keepFxBubble && (old.bubble !== incomingBubble || old.bubbleAt !== (p.bubbleAt || 0))) {
          old.bubbleRecvAt = Date.now();
          old.bubble = incomingBubble; old.bubbleAt = p.bubbleAt || 0;
        }
        old.ts = p.ts; old.away = !!p.away;
        if (old.seat) { var st = seatById(old.seat); if (st) { old.x = st.sx; old.y = st.sy; } }
        next.push(old);
      } else {
        next.push({
          uid: p.uid, nick: rememberNick(p.uid, p.nick) || '손님', avatar: SPRITE_MAP[p.avatar] ? p.avatar : 'nekonin001',
          x: Number(p.x) || SPAWN.x, y: Number(p.y) || SPAWN.y,
          tx: Number(p.x) || SPAWN.x, ty: Number(p.y) || SPAWN.y,
          dir: p.dir || 'down', payloadDir: p.dir || 'down',
          seat: p.seat || '', drink: normPeerDrink(p.drink),
          bubble: p.bubble || '', bubbleAt: p.bubbleAt || 0, bubbleRecvAt: p.bubble ? Date.now() : 0,
          away: !!p.away, bounceAt: 0, ts: p.ts,
          moving: false, walk: 0, sway: 0
        });
      }
    });
    peers = next;
  }
  function applyRemoteMeta(remote) {
    try {
      var nm = normalizeMeta(remote);
      /* v2.4 — 화면 전환 순서 가드 (부사회자 스크린 깜빡임 근본 수정)
         · 방장이 keys.meta 로 되돌려 보내는 스냅샷 중 내가 이미 넘긴 화면보다 순서 번호(screenSeq)가
           낮은 것은 '지나간 옛 화면' → 그 스냅샷으로 화면 상태(발표 부문·수상 결과·커서·모드)를
           되돌리지 않는다. (행사 정보·부문 목록·스크린 설정 등 나머지는 그대로 반영) */
      var curSeq = Number(meta.screenSeq) || 0;
      var remSeq = Number(nm.screenSeq) || 0;
      if (remSeq < curSeq) {
        nm.screenSeq = curSeq;
        nm.screenMode = meta.screenMode;
        nm.announce = meta.announce ? { index: meta.announce.index, name: meta.announce.name, candidates: (meta.announce.candidates || []).slice(), ts: meta.announce.ts } : null;
        nm.result = meta.result ? { kind: meta.result.kind, award: meta.result.award, winner: meta.result.winner, winners: (meta.result.winners || []).slice(), message: meta.result.message, ts: meta.result.ts } : null;
        nm.cursor = meta.cursor;
        nm.currentAward = meta.currentAward;
        if (meta.screen && nm.screen) nm.screen.slideIndex = meta.screen.slideIndex;
        nm.screenMode = (nm.result || nm.announce) ? 'award' : nm.screenMode;
      }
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
  /* v2.0 — 원격 이펙트: 부문 발표(award) · 감정표현(reaction) · 던지기(throw) · 상 건네기(give) */
  function applyRemoteFx(fx) {
    if (!fx || !fx.id) return;
    if (appliedFxIds[fx.id]) return;
    appliedFxIds[fx.id] = true;
    var kind = fx.kind || 'award';
    if (kind === 'award') {
      var idx = clamp(Number(fx.awardIndex) || 0, 0, Math.max(0, meta.awards.length - 1));
      playAwardFx(idx, true);
    } else if (kind === 'reaction') {
      applyReactionFx(fx);
    } else if (kind === 'throw') {
      addProjectile({
        id: fx.id + '-p', item: fx.item === 'tomato' ? 'tomato' : 'flower',
        x0: Number(fx.x0) || 480, y0: Number(fx.y0) || 1100,
        x1: Number(fx.x1) || 480, y1: Number(fx.y1) || 330,
        t0: Date.now(), dur: 760, arc: 170
      });
      sfxPlay(fx.item === 'tomato' ? 'throwTomato' : 'throwFlower', { remote: true });
    } else if (kind === 'give') {
      playGiveFx(fx, true);
    } else if (kind === 'announce') {
      applyAnnounceFx(fx, true);
    } else if (kind === 'resetScreen') {
      /* v2.1 — 지정 MC가 누른 🔄 기본 스크린: 접속자 모두 즉시 기본 화면으로, 방장은 keys.meta 갱신 */
      applyScreenResetLocal(fx.seq != null ? Number(fx.seq) : null);   /* v2.4 — 전환 순서 번호는 보낸 사람 값을 그대로 따른다 */
      if (isHostOnline() && onlineStatus.joined) commitMeta({ silentAdmin: true });
      showToast(t('screen.resetRemote'), 2200);
    }
  }
  function onOnlineStatus(st) {
    onlineStatus = st;
    /* v2.5 — 다른 방(또는 재입장)으로 들어온 게스트는 이전 방의 screenSeq·화면 상태를 버린다.
       (v2.4 의 낡은 스냅샷 가드가 옛 방의 높은 screenSeq 때문에 새 방의 현재 화면을 막던 버그 수정)
       주최자는 로컬 메타가 원본이므로 건드리지 않는다. */
    if (st.joined && st.code) {
      /* v2.6 — 다른 방으로 이동하면 채팅 복구 상태(evicted·repairTries)를 비운다 */
      if (chatStateRoom !== st.code) { chatStateRoom = st.code; resetChatRepairState(); }
      /* owner(방장 uid)는 첫 스냅샷이 와야 알 수 있으므로, uid·owner 를 둘 다 알 때만 판단한다 */
      if (st.uid && st.owner && seqRoomCode !== st.code) {
        seqRoomCode = st.code;
        if (st.uid !== st.owner) {
          meta.screenSeq = 0;
          meta.screenMode = 'main';
          meta.result = null;
          meta.announce = null;
          meta.cursor = -1;
          screenFlash = null;
        }
      }
    } else if (!st.joined && !st.connecting) {
      seqRoomCode = '';
      /* v2.6 — 방 퇴장(leaveRoom) 시 채팅 복구 상태 초기화 */
      chatStateRoom = '';
      resetChatRepairState();
    }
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
    updateMcUi();
    if (stageViewOpen) updateStageNav();
    if (modalState.open === 'online') updateOnlineModalLive();
  }
  function initOnline() {
    if (!window.AwardsOnline) return;
    window.AwardsOnline.init({
      t: function (k, v) { return t(k, v); },
      toast: function (msg, ms) { showToast(msg, ms); },
      getMe: function () {
        return {
          nick: isValidNick(profile.nickname) ? profile.nickname : (nickCache[myUid()] || ''),
          avatar: profile.avatar || 'nekonin001',
          x: Math.round(player.x), y: Math.round(player.y), dir: player.dir,
          seat: player.seat || '',
          drink: (drink && drink.pct > 0) ? { id: drink.id, pct: drink.pct } : null,
          bubble: player.bubble || '', bubbleAt: player.bubbleAt || 0
        };
      },
      getMeta: function () { return meta; },
      getGuestbook: function () { return guestbook; },
      applyMeta: applyRemoteMeta,
      applyGuestbook: applyRemoteGuestbook,
      applyChat: applyRemoteChat,
      applySlide: applyRemoteSlide,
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
    dom.lobbyBgmBtn = $('lobbyBgmBtn');
    dom.lobbyBgmIcon = $('lobbyBgmIcon');
    dom.lobbyLangBtn = $('lobbyLangBtn');
    dom.lobbyTitle = $('lobbyTitle');
    dom.lobbySubtitle = $('lobbySubtitle');
    dom.enterBtn = $('enterBtn');
    dom.hudTitle = $('hudTitle');
    dom.hudNow = $('hudNow');
    dom.langBtn = $('langBtn');
    dom.onlineBtn = $('onlineBtn');
    dom.onlineBadge = $('onlineBadge');
    dom.ticketBtn = $('ticketBtn');
    dom.adminBtn = $('adminBtn');
    dom.giveBtn = $('giveBtn');
    dom.sfxBtn = $('sfxBtn');
    dom.sfxIcon = $('sfxIcon');
    dom.bgmBtn = $('bgmBtn');
    dom.bgmIcon = $('bgmIcon');
    dom.bgmAudio = $('bgmAudio');
    dom.drumAudio = $('drumAudio');
    dom.awardAudio = $('awardAudio');
    dom.ctxWrap = $('ctxWrap');
    dom.ctxBtn = $('ctxBtn');
    dom.stageViewBtn = $('stageViewBtn');
    dom.joyWrap = $('joyWrap');
    dom.joyBase = $('joyBase');
    dom.joyKnob = $('joyKnob');
    dom.joyToggle = $('joyToggle');
    dom.hudBottom = $('hudBottom');
    dom.quickBar = $('quickBar');
    dom.reactionBar = $('reactionBar');
    dom.quickToggleBtn = $('quickToggleBtn');
    dom.throwFlowerBtn = $('throwFlowerBtn');
    dom.throwTomatoBtn = $('throwTomatoBtn');
    dom.chatToggleBtn = $('chatToggleBtn');
    dom.chatUnread = $('chatUnread');
    dom.chatPanel = $('chatPanel');
    dom.chatPanelClose = $('chatPanelClose');
    dom.chatList = $('chatList');
    dom.chatCount = $('chatCount');
    dom.stageView = $('stageView');
    dom.stageViewClose = $('stageViewClose');
    dom.stageWrap = $('svStageWrap');
    dom.stageCanvas = $('stageCanvas');
    dom.svMedia = $('svMedia');
    dom.svScroll = $('svScroll');
    dom.svAwardName = $('svAwardName');
    dom.svAwardWinner = $('svAwardWinner');
    dom.svAwardComment = $('svAwardComment');
    dom.svSlides = $('svSlides');
    dom.svSlideNum = $('svSlideNum');
    dom.svSlideNote = $('svSlideNote');
    dom.svPrev = $('svPrev');
    dom.svNext = $('svNext');
    dom.svGiveBtn = $('svGiveBtn');
    dom.svResetBtn = $('svResetBtn');
    dom.svCtlBtn = $('svCtlBtn');
    dom.svReactionBar = $('svReactionBar');
    dom.svReactions = $('svReactions');
    dom.bgmBar = $('bgmBar');
    dom.bgmPip = $('bgmPip');
    dom.bgmFrame = $('bgmFrame');
    dom.bgmPlayHint = $('bgmPlayHint');
    dom.bgmLabel = $('bgmLabel');
    dom.bgmToggleBtn = $('bgmToggleBtn');
    dom.bgmPopBtn = $('bgmPopBtn');
    dom.bgmCloseBtn = $('bgmCloseBtn');
    dom.drinkDock = $('drinkDock');
    dom.drinkDockName = $('drinkDockName');
    dom.drinkDockPct = $('drinkDockPct');
    dom.drinkDockFill = $('drinkDockFill');
    dom.drinkDockIcon = $('drinkDockIcon');
    dom.sipBtn = $('sipBtn');
    dom.reorderBtn = $('reorderBtn');
    dom.chatForm = $('chatForm');
    dom.chatInput = $('chatInput');
    dom.langPop = $('langPop');
    dom.langPopList = $('langPopList');
    dom.toast = $('toast');
    dom.modalRoot = $('modalRoot');
    dom.modalBackdrop = $('modalBackdrop');
    dom.modalPanel = $('modalPanel');
  }

  function bindGlobalEvents() {
    dom.enterBtn.addEventListener('click', function () {
      if (!profile.nickname) { openAvatarModal('enter'); return; }
      enterMap();
      showToast(t('toast.welcome'), 3000);
    });
    /* 상단 🌐 (v2.3 — 🎨 테마 버튼·테마 팝업 제거) */
    dom.lobbyLangBtn.addEventListener('click', function (e) { e.stopPropagation(); togglePop(dom.langPop); });
    dom.langBtn.addEventListener('click', function (e) { e.stopPropagation(); togglePop(dom.langPop); });
    dom.langPop.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pop-lang]');
      if (b) setLang(b.getAttribute('data-pop-lang'));
    });
    document.addEventListener('pointerdown', function (e) {
      if (!dom.langPop.contains(e.target) && !dom.langBtn.contains(e.target) && !dom.lobbyLangBtn.contains(e.target)) hidePops();
    });

    /* HUD 버튼 */
    dom.onlineBtn.addEventListener('click', openOnlineModal);
    dom.ticketBtn.addEventListener('click', openTicketModal);
    dom.adminBtn.addEventListener('click', openAdminModal);
    if (dom.sfxBtn) dom.sfxBtn.addEventListener('click', function (e) { e.stopPropagation(); toggleSfx(); });
    bindSfxUnlock();                     /* v2.1 — 첫 사용자 제스처에서 AudioContext 생성·resume */
    /* v2.2 — 🎵 내장 BGM 토글 · v2.3 — 로비 🎵 버튼도 같은 핸들러(상태 공유) */
    if (dom.bgmBtn) dom.bgmBtn.addEventListener('click', onBgmButtonClick);
    if (dom.lobbyBgmBtn) dom.lobbyBgmBtn.addEventListener('click', onBgmButtonClick);
    bindBuiltinBgmUnlock();              /* v2.2 — 첫 사용자 제스처에서 내장 BGM 시작 시도 */
    dom.ctxBtn.addEventListener('click', function () { performCtxAction(dom.ctxBtn.dataset.act); });
    dom.sipBtn.addEventListener('click', sipDrink);
    dom.reorderBtn.addEventListener('click', openDrinkModal);
    dom.chatForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = (dom.chatInput.value || '').trim();
      if (!text) return;
      dom.chatInput.value = '';
      sendChat(text);
    });
    /* v2.0 — 상 건네기 · 무대 보기 버튼 */
    if (dom.giveBtn) dom.giveBtn.addEventListener('click', openGiveAwardModal);
    if (dom.stageViewBtn) dom.stageViewBtn.addEventListener('click', function () { stageViewOpen ? closeStageView() : openStageView(); });
    if (dom.stageViewClose) dom.stageViewClose.addEventListener('click', closeStageView);
    if (dom.svPrev) dom.svPrev.addEventListener('click', function () { changeSlide(-1); });
    if (dom.svNext) dom.svNext.addEventListener('click', function () { changeSlide(1); });
    if (dom.svGiveBtn) dom.svGiveBtn.addEventListener('click', openGiveAwardModal);
    if (dom.svResetBtn) dom.svResetBtn.addEventListener('click', function () { resetScreen(); });
    if (dom.svCtlBtn) dom.svCtlBtn.addEventListener('click', openScreenCtlModal);
    /* v2.1 — 무대 보기 캔버스의 대형 스크린을 눌러도 다음 부문 두구두구 발표 (방장·MC 전용) */
    if (dom.stageCanvas) dom.stageCanvas.addEventListener('click', function (e) {
      var r = dom.stageCanvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var fxr = (e.clientX - r.left) / r.width, fyr = (e.clientY - r.top) / r.height;
      var wx = STAGE_VIEW_RECT.x + fxr * STAGE_VIEW_RECT.w;
      var wy = STAGE_VIEW_RECT.y + fyr * STAGE_VIEW_RECT.h;
      if (wx >= SCREEN_RECT.x - 8 && wx <= SCREEN_RECT.x + SCREEN_RECT.w + 8 && wy >= SCREEN_RECT.y - 8 && wy <= SCREEN_RECT.y + SCREEN_RECT.h + 8) {
        if (!amIMc()) { showToast(t('screen.onlyMc')); return; }
        announceNextAward();
      }
    });
    /* v2.1 — 유튜브 미니 BGM 바 (접기/펼치기 · 닫기 · 첫 ▶ 안내) */
    if (dom.bgmToggleBtn) dom.bgmToggleBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      bgm.collapsed = !bgm.collapsed;
      updateBgmBar();
    });
    if (dom.bgmCloseBtn) dom.bgmCloseBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      bgm.closed = true;
      syncBgmBar();
      showToast(t('bgm.closed'), 1800);
    });
    /* v2.2 — ↗ 크게 보기: 미니 플레이어의 같은 영상을 큰 🎬 영상 창(모달)으로 열기 */
    if (dom.bgmPopBtn) dom.bgmPopBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var id = bgmYtId();
      if (id) openVideoModal(id);
    });
    if (dom.bgmBar) dom.bgmBar.addEventListener('pointerdown', function () { if (!bgm.hintHidden) { bgm.hintHidden = true; updateBgmBar(); } });
    /* 빠른 감정표현 (아래 바 · 무대 보기 공용) + 던지기 */
    document.addEventListener('click', function (e) {
      var rb = e.target.closest ? e.target.closest('[data-react-idx]') : null;
      if (rb) { e.preventDefault(); react(Number(rb.getAttribute('data-react-idx')) || 0); return; }
      var tb = e.target.closest ? e.target.closest('[data-throw]') : null;
      if (tb) { e.preventDefault(); throwItem(tb.getAttribute('data-throw')); return; }
    });
    /* 감정표현 바 접기/펼치기 */
    if (dom.quickToggleBtn) dom.quickToggleBtn.addEventListener('click', function () {
      var closed = dom.hudBottom.classList.toggle('qb-closed');
      dom.quickToggleBtn.setAttribute('aria-expanded', closed ? 'false' : 'true');
      syncDockHeight();
    });
    /* 💬 채팅 패널 */
    if (dom.chatToggleBtn) dom.chatToggleBtn.addEventListener('click', function (e) { e.stopPropagation(); toggleChatPanel(); });
    if (dom.chatPanelClose) dom.chatPanelClose.addEventListener('click', function () { setChatPanel(false); });
    /* iframe(YouTube) 안에서 한 번 누르면 재생 힌트 숨김 */
    window.addEventListener('blur', function () { if (stageViewOpen) hideMediaHint(); bgm.hintHidden = true; if (dom.bgmPlayHint) dom.bgmPlayHint.classList.add('off'); });
    if (dom.svMedia) dom.svMedia.addEventListener('pointerdown', function () { mediaHintHidden = true; }, true);

    /* 모달 닫기 */
    dom.modalBackdrop.addEventListener('click', closeModal);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (modalState.open) { closeModal(); return; }
        if (stageViewOpen) { closeStageView(); return; }
        if (!dom.langPop.classList.contains('hidden')) { hidePops(); return; }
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
      if (modalState.open || stageViewOpen) return;
      var tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      var dir = KEYMAP[e.code] || KEYNAME[e.key];
      if (dir) { keys[dir] = true; e.preventDefault(); }
    });
    window.addEventListener('keyup', function (e) {
      var dir = KEYMAP[e.code] || KEYNAME[e.key];
      if (dir) { keys[dir] = false; }
    });
    window.addEventListener('blur', function () { keys = {}; endJoystick(); });
    window.addEventListener('resize', function () { resizeMapCanvas(); computeCamera(); syncDockHeight(); applyJoystickVisibility(); });
    window.addEventListener('orientationchange', function () { resizeMapCanvas(); computeCamera(); syncDockHeight(); applyJoystickVisibility(); });
    /* 모바일 가상 조이스틱 */
    bindJoystick();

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
      if (stageViewOpen) drawStageView(tNow);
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
    /* v2.3 — 테마는 항상 기본(로열 골드) 단일 고정 */
    pal = PALETTES[DEFAULT_THEME];
    document.documentElement.setAttribute('data-theme', DEFAULT_THEME);
    loadSprites();
    buildGround();
    buildReactionButtons();
    applyI18n();
    resizeMapCanvas();
    bindGlobalEvents();
    initOnline();
    updateDrinkDock();
    syncDockHeight();
    applyJoystickVisibility();
    /* v2.3 — 로비(첫 화면) 진입 즉시 내장 BGM 재생 시도 (차단 시 조용히 대기 → 첫 터치에 재생) */
    builtinBgmBoot();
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
          screenMode: meta.screenMode || 'main',
          screenSeq: meta.screenSeq || 0,
          currentAward: meta.currentAward,
          awards: meta.awards.map(function (a) { return { id: a.id, name: a.name, winner: a.winner, comment: a.comment, candidates: (a.candidates || []).slice() }; }),
          gift: { title: meta.gift.title, message: meta.gift.message, allowGiftDownload: !!meta.gift.allowGiftDownload, hasImage: !!meta.gift.image, imageLen: (meta.gift.image || '').length }
        },
        screenText: { line: currentScreenLine(), award: currentAwardName(), main: mainScreenInfo(), hudNow: dom.hudNow ? dom.hudNow.textContent : '' },
        profile: { avatar: profile.avatar, nickname: profile.nickname, ticketSeat: profile.ticketSeat },
        player: {
          x: Math.round(player.x * 10) / 10, y: Math.round(player.y * 10) / 10, dir: player.dir,
          moving: player.moving, seat: player.seat, sway: player.sway, walk: player.walk,
          bubble: player.bubble, bubbleAt: player.bubbleAt, speech: player.speech || ''
        },
        drink: (drink && drink.pct > 0) ? { id: drink.id, pct: drink.pct } : null,
        confetti: confetti.length,
        spotlightBoost: Math.round(spotlightBoost * 100) / 100,
        podiumSpeech: podiumSpeech ? { text: podiumSpeech.text, until: podiumSpeech.until } : null,
        guestbook: guestbook.map(function (g) { return { id: g.id, name: g.name, avatar: g.avatar, text: g.text, ts: g.ts }; }),
        giftClaimed: giftClaimed,
        overlaysDrawn: overlayDrawn, overlaysCulled: overlayCulled,
        zoom: zoom, cam: { x: Math.round(cam.x), y: Math.round(cam.y) },
        ctxAction: dom.ctxBtn ? dom.ctxBtn.dataset.act : '',
        peers: peers.map(function (p) { return { uid: p.uid, nick: p.nick, avatar: p.avatar, x: p.x, y: p.y, tx: p.tx, ty: p.ty, dir: p.dir, seat: p.seat, drink: p.drink, bubble: p.bubble, bubbleAt: p.bubbleAt, away: !!p.away }; }),
        online: st ? { joined: st.joined, code: st.code, owner: st.owner, uid: st.uid, connecting: st.connecting, error: st.error, errorQuota: st.errorQuota, isOwner: st.isOwner, peerCount: st.peers ? st.peers.length : 0, max: st.max, updatedBy: st.updatedBy || '' } : null,
        adminBtnHidden: dom.adminBtn ? dom.adminBtn.classList.contains('hidden') : null,
        /* v2.0 상태 */
        isMC: amIMc(),
        isHost: isHostOnline(),
        mcUids: (meta.mcUids || []).slice(),
        giveBtnHidden: dom.giveBtn ? dom.giveBtn.classList.contains('hidden') : null,
        stageScreen: {
          kind: screenKind(),
          youtubeUrl: (meta.screen && meta.screen.youtubeUrl) || '',
          youtubeId: (meta.screen && meta.screen.youtubeId) || '',
          gsheetUrl: (meta.screen && meta.screen.gsheetUrl) || '',
          discordUrl: (meta.screen && meta.screen.discordUrl) || '',
          slideCount: ((meta.screen && meta.screen.slides) || []).length,
          slideIndex: currentSlideIndex(),
          slideLen: ((meta.screen && meta.screen.slides) || []).map(function (s) { return String(s || '').length; })
        },
        chat: chatLog.map(function (c) { return { id: c.id, kind: c.kind, uid: c.uid, nick: c.nick, text: c.text, ts: c.ts, at: c._at || 0 }; }),
        /* v2.6 — 채팅 복구 상태(테스트용): 50개 밖 evicted 수 · 재전송 횟수 기록 수 */
        chatEvictedCount: chatEvictedQueue.length,
        chatRepairTryCount: Object.keys(chatRepairTries).length,
        chatRepairTriesMap: (function () { var o = {}; for (var k in chatRepairTries) if (Object.prototype.hasOwnProperty.call(chatRepairTries, k)) o[k] = chatRepairTries[k]; return o; })(),
        chatRoomStateCode: chatStateRoom,
        chatPanelOpen: chatPanelOpen,
        chatUnread: chatUnread,
        quickBarClosed: dom.hudBottom ? dom.hudBottom.classList.contains('qb-closed') : null,
        stageViewOpen: stageViewOpen,
        joystick: { visible: dom.joyWrap ? !dom.joyWrap.classList.contains('hidden') : false, on: dom.joyWrap ? dom.joyWrap.classList.contains('joy-on') : false, active: joystick.active, vecX: Math.round(joystick.vecX * 100) / 100, vecY: Math.round(joystick.vecY * 100) / 100 },
        playerExtra: { bounceAt: player.bounceAt || 0, speechUntil: player.speechUntil || 0 },
        speechFx: Object.keys(speechFx).map(function (u) { return { uid: u, text: speechFx[u].text, until: speechFx[u].until }; }),
        trophies: Object.keys(trophies).map(function (u) { return { uid: u, until: trophies[u].until }; }),
        screenFlash: screenFlash ? { kind: screenFlash.kind, award: screenFlash.award, winner: screenFlash.winner, winners: (screenFlash.winners || []).slice(), joint: !!screenFlash.joint, message: screenFlash.message, until: screenFlash.until } : null,
        projectiles: projectiles.length,
        bursts: bursts.length,
        throws: throwCount,
        peersExtra: peers.map(function (p) { return { uid: p.uid, bounceAt: p.bounceAt || 0, bubbleRecvAt: p.bubbleRecvAt || 0 }; }),
        dockH: document.documentElement.style.getPropertyValue('--dock-h'),
        /* v2.1 상태 */
        sfx: sfxState(),
        /* v2.2 상태 — 내장 배경음악 */
        builtinBgm: builtinBgmState(),
        screenResult: meta.result ? { kind: meta.result.kind, award: meta.result.award, winner: meta.result.winner, winners: (meta.result.winners || []).slice(), joint: !!(meta.result.winners && meta.result.winners.length >= 2), message: meta.result.message, ts: meta.result.ts } : null,
        announce: meta.announce ? { index: meta.announce.index, name: meta.announce.name, candidates: (meta.announce.candidates || []).slice(), ts: meta.announce.ts } : null,
        cursor: meta.cursor,
        nickCache: JSON.parse(JSON.stringify(nickCache || {})),
        svResetBtnHidden: dom.svResetBtn ? dom.svResetBtn.classList.contains('hidden') : null,
        svAward: { name: dom.svAwardName ? dom.svAwardName.textContent : '', winner: dom.svAwardWinner ? dom.svAwardWinner.textContent : '', comment: dom.svAwardComment ? dom.svAwardComment.textContent : '' },
        giveResetBtnExists: !!$('giveResetBtn'),
        svReactionBadges: dom.svReactions ? dom.svReactions.children.length : 0,
        videoModalOpen: videoModalOpen,
        bgm: { hidden: dom.bgmBar ? dom.bgmBar.classList.contains('hidden') : null, collapsed: !!bgm.collapsed, closed: !!bgm.closed, id: bgm.id, sig: bgm.sig, frameSrc: dom.bgmFrame ? (dom.bgmFrame.getAttribute('src') || '') : '', hintShown: !!(dom.bgmPlayHint && !dom.bgmPlayHint.classList.contains('off')), label: dom.bgmLabel ? dom.bgmLabel.textContent : '', popBtn: !!dom.bgmPopBtn, toggleText: dom.bgmToggleBtn ? dom.bgmToggleBtn.textContent : '' }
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
    setTheme: setTheme, setLang: setLang, DEFAULT_THEME: DEFAULT_THEME,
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
    sendChat: sendChat,
    react: react,
    throwItem: throwItem,
    openStageView: openStageView,
    closeStageView: closeStageView,
    changeSlide: changeSlide,
    setChatPanel: setChatPanel,
    toggleChatPanel: toggleChatPanel,
    openChatPanel: function () { setChatPanel(true); },
    openGiveAwardModal: openGiveAwardModal,
    doGiveAward: doGiveAward,
    toggleMc: toggleMc,
    grantMc: function (uid) { if ((meta.mcUids || []).indexOf(uid) < 0) return toggleMc(uid); return true; },
    revokeMc: function (uid) { if ((meta.mcUids || []).indexOf(uid) >= 0) return toggleMc(uid); return true; },
    setScreen: function (sc) {
      meta.screen = normScreen(sc);
      meta.result = null;
      meta.announce = null;
      bgm.closed = false;
      commitMeta({ silentAdmin: true });
      if (stageViewOpen) refreshStageView();
      return true;
    },
    resetScreen: resetScreen,
    openScreenCtlModal: openScreenCtlModal,
    moveAward: moveAward,
    openVideoModal: openVideoModal,
    syncBgmBar: syncBgmBar,
    addStageReaction: addStageReaction,
    setSfx: function (on) { setSfx(!!on, true); return sfx.on; },
    toggleSfx: toggleSfx,
    sfxPlay: sfxPlay,
    getSfxState: sfxState,
    setBgm: function (on) { setBuiltinBgm(!!on, true); return bgmBuiltin.on; },
    toggleBgm: toggleBuiltinBgm,
    getBgmState: builtinBgmState,
    setJoystick: function (on) { joystick.force = true; joystick.on = !!on; applyJoystickVisibility(); return joystick.on; },
    parseYouTubeId: parseYouTubeId,
    parseGSheetEmbed: parseGSheetEmbed,
    parseDiscordUrl: parseDiscordUrl,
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
