# 🏆 온라인 시상식 무대 (`online-awards`) v1.1

레드카펫 입장 로비 → **시상식 무대 & 관객석** 탑다운 도트 맵에서 함께 즐기는 독립 웹앱(PWA)입니다.
기존 `saengka-online`(생카)과 같은 방식이지만 **카페가 무대·관객석으로 바뀐** 별도 앱이며,
기존 프로젝트 파일은 하나도 수정하지 않았습니다. (읽기·에셋 복사만 함)
**굿즈·럭키드로우는 넣지 않았습니다.** (방문객 티켓 = 🎟️ VIP 초대권, 웰컴 기프트, 웰컴 드링크만)

- 버전: **v1.1**
- 라이브: https://ssspsy02.github.io/online-awards/ (GitHub 공개 저장소 `ssspsy02/online-awards`, GitHub Pages `main` / 루트)
- 코드 버전 쿼리: `?v=1.1` (HTML·JS·CSS 버전 엇갈림 방지)
- 서비스 워커 캐시: `online-awards-awards-v2` (`sw.js`, HTML/JS/CSS/JSON = network-first, 이미지·폰트 = cache-first, 등록 시 `updateViaCache:'none'`)

### v1.1 변경 사항 (2026-12-29)

- **로비 하단 정리(390 폭 겹침 수정)**: 하단 트로피와 안내 문구 `레드카펫을 따라 무대와 관객석으로 들어와 보세요`·입장 버튼이 겹치던 문제를 수정했습니다. `drawLobby` 가 캔버스 아치(발랑스 상단 띠 아래)와 트로피 꼭대기 위를 같은 식으로 계산해 `#lobbyInner` 의 위/아래 여백으로 넣고, `.lobby-hint` 에 `word-break: keep-all` 을 적용했습니다. (390×844: 안내 문구 아래 → 트로피 꼭대기 간격 83px, 겹침 0 · 320×640 에서도 13px 확보)
- **VIP 초대권 모달 안내 문구 줄바꿈**: `.modal-sub` 에 `word-break: keep-all; overflow-wrap: anywhere; text-wrap: balance;` 를 적용해 끝의 `요` 한 글자만 다음 줄로 넘어가던 고아 줄바꿈을 없앴습니다. (390 폭에서 두 줄 균형: `내 이름과 좌석이 찍힌 오늘 밤의` / `초대권 — PNG로 저장해 추억해 보세요`)
- **버전 갱신**: `index.html` 자산 `?v=1.1`, `sw.js` `CACHE_VERSION = 'awards-v2'`(캐시 이름 `online-awards-awards-v2`), `app.js` `VERSION = '1.1'`.

---

## 1. 바로 실행

```bash
cd exports/online-awards
python3 -m http.server 8080
# 브라우저에서 http://localhost:8080/ 열기
```

정적 파일만으로 동작합니다(빌드 없음). GitHub Pages 등 하위 경로(`/online-awards/`)에도 그대로 올릴 수 있고, 모든 경로는 상대 경로(`./`)입니다.

---

## 2. 화면과 기능

### 2-1. 입장 로비 (첫 화면)
- 극장/시상식 입구 분위기의 **도트 아치 · 벨벳 커튼 · 반짝이는 전구 · 레드카펫 · 골드 로프** (Canvas 코드로 직접 그림, 애니메이션)
- 기본 제목 `2026 연말시상식`, 부제 `올해도 함께해 줘서 고마워요`, 입장 버튼 `🎟️ 시상식 입장하기`
- **테마 3종**: `✨ 로열 골드`(기본) · `🍷 벨벳 버건디` · `🌌 미드나잇 블루` — 로비 버튼 + 우상단 `🎨`
- 우상단 `🌐` 언어: 한국어(기본) / English / 日本語 / 中文 — **UI 라벨만 번역**하고 행사 제목·수상 부문·방명록·닉네임 등 사용자 입력 문구는 원문 그대로 보존
- 하단 출처 표기: `ぴぽや (Pipoya)` · `Galmuri` 링크 포함

### 2-2. 메인 맵 — 시상식 무대 & 관객석 (Canvas, 월드 960×1280)
- **상단 중앙 시상식 무대**: 벨벳 커튼 · 발랑스 전구 · **대형 스크린**(행사 제목 + 현재 수상 부문 + 수상자 + 한 줄 코멘트) · 스포트라이트 원추 빔 3개 · 연단(Podium) · 황금 트로피
  - 무대 계단으로 올라가 **연단 근처에서 탭(=수상 소감 말풍선 버튼) → 수상 소감 말풍선 + 폭죽(컨페티) + 스포트라이트 강조**
  - **대형 스크린을 클릭/탭 → 다음 시상 부문 발표** + 컨페티 + 연단 말풍선 (온라인이면 모두의 화면에 컨페티 트리거)
- **중앙 레드카펫 통로**: 입구에서 무대 계단까지, 골드 스탠션 로프·다이아 패턴
- **좌우 관객석**: 벨벳 의자 **16석**(왼쪽 A1~A8 · 오른쪽 B1~B8, 4줄×2열씩) — 앉기 가능, 착석 시 항상 **무대 방향(`up`)** 고정. 의자 번호가 VIP 초대권 좌석 번호에 반영됨
- **하단 좌측 웰컴 드링크 바**: 논알콜 스파클링 · 아메리카노 · 자몽 에이드 · 핫초코 4종. 주문하면 캐릭터가 컵을 들고, `한 모금`마다 **100 → 75 → 50 → 25 → 0%**. 다시 주문하면 새로 100% 시작. 화면 우하단 드링크 도크에 남은 양 표시
- **하단 우측 웰컴 기프트(구디백) 데스크**: `웰컴 기프트 열기` → 수령 → 감사 카드 + **VIP 기념 배지** + 주최자 업로드 이미지 슬롯(기본 공란). 주최자 토글(기본 OFF)로 **원본 이미지 저장 허용/차단**
- **무대 우측 옆 포토월(Step & Repeat)**: 배경 3종(골드 스텝 / 벨벳 커튼 / 미드나잇) · 프레임 3종(골드 스타 / 리본 / 심플) + 아바타 + 이름 → **PNG 저장**
- **무대 좌측 옆 축하 방명록 보드**: 최근 메시지 미리보기 + 모달에서 작성/조회. **무깜빡임**(변경된 때에만 DOM을 갱신하고 기존 노드를 재사용)
- **아바타**: Pipoya NEKONIN 고양이·곰 **32종 스프라이트 그리드** + 닉네임(최대 12자) + 🎲 랜덤 + 미니 무대 미리보기
- **부드러운 걷기**: 이동 중에만 `±0.04rad` 사인파 흔들림, 정지 시 0으로 감쇠. 이동 속도 **240px/s**
- **시야 밖 이름표·말풍선 컬링** (화면 밖 개체의 이름표/말풍선은 그리지 않음)
- **말풍선/채팅**: 하단 입력창에서 말하기 → 캐릭터 위 말풍선(6초)
- **조작**: 모바일·PC **탭/클릭 이동** + **WASD / 방향키** 이동. 가까이 가면 화면 하단에 맥락 버튼(💺 좌석 앉기 / 🎤 수상 소감 / 🍹 드링크 주문 / 🎁 기프트 / 📸 포토월 / ✍️ 방명록 / 🧍 일어서기)이 나타남. 물건을 직접 탭하면 가까이 걸어가서 자동으로 이용

### 2-3. 방문객 티켓 — `🎟️ VIP 초대권`
- 닉네임 · 아바타 · 행사명 · 날짜 · **좌석 번호**(앉은 좌석, 앉지 않았으면 `자유석`)가 찍힌 도트 티켓 모달 + **PNG 저장** (`awards-ticket-<닉네임>.png`)

### 2-4. 주최자 관리 모달 (`⚙️`) — 4탭
1. **행사 정보**: 제목 · 부제 · 날짜 · 현재 무대 스크린 문구 → 저장하면 로비·HUD·무대 스크린·VIP 초대권에 바로 반영
2. **시상 부문**: 부문명 · 수상자 · 한 줄 코멘트 **추가 / 수정 / 삭제(2단계 확인)** + **발표** 버튼(무대 스크린 전환 + 컨페티 + 연단 말풍선)
3. **웰컴 기프트**: 제목 · 감사 문구 · 이미지 업로드(자동 압축) · **원본 이미지 저장 허용 토글(기본 OFF)** · 저장
4. **데이터**: **JSON 백업 다운로드** · **JSON 복원** · **전체 초기화**(2단계 확인 → 새로 시작)

### 2-5. 저장 방지 (`awards-protect`)
- 일반 우클릭 · 드래그 · 길게 눌러 저장 · 텍스트 드래그 선택 방지(CSS `user-select:none` / `-webkit-touch-callout:none` / `-webkit-user-drag:none` + JS `contextmenu`·`dragstart`·`selectstart` 차단). 입력창은 예외
- **공식 저장 버튼은 정상 동작**: 티켓 PNG · 포토월 PNG · (허용 시) 웰컴 기프트 원본 이미지 · JSON 백업

### 2-6. 테마 · 언어
- 테마 3종은 CSS 변수(`html[data-theme]`) + Canvas 팔레트(`PALETTES`)를 함께 바꿔 로비·무대·의자·카펫·컨페티 색까지 즉시 전환
- 번역은 `i18n.js` 의 UI 라벨 149키 × 4개 언어. 사용자 데이터는 번역하지 않음

---

## 3. 실시간 온라인 (`👥` · `online.js` + `firebase-config.js`)

기존 온라인 생카(`saengka-online`)와 **같은 무료 Firebase Spark 프로젝트를 재사용**하되, Firestore 컬렉션을 **100% 분리**했습니다.

| 구분 | 온라인 생카 | 온라인 시상식 |
|---|---|---|
| 방 문서 | `saengka/{cafeCode}` | **`awards/{roomCode}`** (`kind: 'awards'`, `XXXX-XXXX`) |
| 큰 이미지 | `saengka/{cafeCode}/assets/{assetKey}` | **`awards/{roomCode}/assets/{assetKey}`** (웰컴 기프트 이미지 `gift_image`, 950KB 안전선) |

- `firebase-config.js` 의 값(`projectId: "saengka-online"` 등)은 `exports/saengka-online/firebase-config.js` 와 **완전히 동일한 공개 값**을 그대로 복사했습니다. (생카 파일은 수정하지 않음)
- **초대 링크**: `?awards=XXXX-XXXX` 또는 `?room=XXXX-XXXX` 로 자동 입장. `👥` 버튼(온라인 모달)에서 방 만들기 · 방 코드로 입장 · 방 코드/초대 링크 복사 · 방 나가기 · 접속자 목록 확인
- **게스트(방장이 아닌 접속자)에게는 `⚙️` 주최자 관리 버튼이 숨겨집니다.** 방장(방을 만든 사람)에게만 표시. 로컬 모드(방 미접속)에서는 내 기기 저장소로 관리 가능
- 한 방 최대 **10명**
- **실시간 동기화 대상**
  - 접속자 닉네임 · 아바타 · 좌표 · 방향 — 타인 이동은 **280px/s 보간 이동** (2초 스로틀 + 정지 후 마지막 좌표 1회 전송, 동일 값 스킵, 12초 heartbeat, 25초 지난 유령 정리)
  - **좌석(`seat`)** · **드링크(`drink`: id/pct)** · **말풍선(`bubble`, `bubbleAt`)**
  - **행사 정보 · 시상 부문 · 현재 발표 부문 · 웰컴 기프트(`allowGiftDownload` 포함)** (`keys.meta`, 방장만 — 700ms 디바운스)
  - **축하 방명록** (`keys.guestbook`, 400ms 디바운스, id 기준 합집합 병합, **무깜빡임** 목록 갱신)
  - **컨페티 트리거** (`keys.fx` — 방장이 부문을 발표하면 모든 접속자 화면에 폭죽 + 연단 말풍선)
- **안전장치**: 모든 요청 **15초 타임아웃** · 같은 값 쓰기 스킵 · **무료 일일 한도 초과(`resource-exhausted`) 시 친절 안내 + 로컬 모드 자동 폴백** · 권한 오류/오프라인/익명 로그인 실패/방 없음/정원 초과/잘못된 코드 등 한국어 안내 · 연결이 끊겨도 앱은 로컬 모드로 100% 계속 동작
- 브라우저가 숨겨지거나 페이지를 떠나면 내 presence를 정리하고, 다시 보이면 즉시 재전송

### ⚠️ Firestore 규칙 게시 (통합 `firestore.rules`)

`exports/online-awards/firestore.rules` 는 **통합본**입니다.

- 기존 `exports/saengka-online/firestore.rules` 의 **`match /saengka/{cafeCode}` 블록을 문구·들여쓰기까지 100% 그대로 보존**하고, 그 아래에 `match /awards/{roomCode}` + `match /awards/{roomCode}/assets/{assetKey}` 블록을 추가했습니다. (catch-all `match /{document=**}` 는 맨 아래 그대로)
- **콘솔 게시 방법**
  1. <https://console.firebase.google.com> → 프로젝트 **`saengka-online`** 선택
  2. 왼쪽 **Firestore Database → 규칙(Rules)** 탭
  3. 이 저장소의 `firestore.rules` **전체 내용**을 그대로 붙여넣고 **[게시(Publish)]**
  4. Authentication → Sign-in method → **익명(Anonymous)** 이 켜져 있는지 확인 (생카와 공용, 이미 켜져 있으면 그대로)
- 주의: 게시하면 기존 `saengka/{cafeCode}` 규칙이 사라지는 것이 아니라 **통합본 전체(생카 블록 + 시상식 블록)로 대체**됩니다. 생카 블록은 원문 그대로라 생카 앱도 계속 정상 동작합니다.
- 규칙을 아직 게시하지 않아도 시상식 앱은 **로컬 모드로 안전하게** 동작하고, 온라인 연결 시도 시에만 권한 안내가 표시됩니다.

---

## 4. 저장 · 데이터

| 키 (localStorage) | 내용 |
|---|---|
| `awards_v1_meta` | 행사 정보 · 시상 부문 · 현재 부문 · 웰컴 기프트(이미지 포함) |
| `awards_v1_profile` | 아바타 id · 닉네임 · 좌석 번호(`ticketSeat`) |
| `awards_v1_guestbook` | 축하 방명록(최대 150개) |
| `awards_v1_theme` / `awards_v1_lang` | 테마(`royal`/`velvet`/`midnight`) · 언어(`ko`/`en`/`ja`/`zh`) |
| `awards_v1_gift_claimed` | 웰컴 기프트 수령 여부 |

- IndexedDB `awards-v1` → 저장소 `kv` → 키 `gift_image`: 웰컴 기프트 이미지 백업(localStorage 용량 초과 대비). 실패해도 무시하고 계속 동작
- 모든 localStorage/IndexedDB 접근은 try/catch 로 감싸 **저장소가 막힌 브라우저에서도 앱이 정상 동작**합니다.
- 관리 → 데이터 탭의 **JSON 백업/복원**은 위 데이터를 모두 한 파일(`online-awards-backup-YYYYMMDD-HHmm.json`)로 저장/복원합니다.

---

## 5. 파일 구조

```
exports/online-awards/
├── index.html            로비 · 맵 HUD · 팝업 · 모달 루트
├── styles.css            3테마 CSS 변수 · 레이아웃 · 모달 · 반응형(390~1280)
├── i18n.js               UI 라벨 번역 ko/en/ja/zh (149키)
├── app.js                로비/맵 Canvas 렌더 · 이동·충돌·좌석 · 드링크/기프트/포토월/방명록/티켓/관리 · i18n 적용 · 온라인 훅
├── online.js             실시간 온라인 (awards/{roomCode} · Firestore · presence/meta/guestbook/fx)
├── firebase-config.js    saengka-online 과 동일한 공개 Firebase 설정 (window.AWARDS_FIREBASE_CONFIG)
├── firestore.rules       통합 보안 규칙 (saengka 블록 원문 보존 + awards 블록 추가)
├── sw.js                 서비스 워커 (network-first 코드 자원, cache-first 이미지/폰트, cache awards-v1)
├── manifest.json         PWA 매니페스트
├── icon-192.png / icon-512.png / apple-touch-icon.png  (코드로 그린 트로피 아이콘)
└── assets/
    ├── nekonin/pipo-nekonin001~032.png   Pipoya NEKONIN 32종 (96×128, 4방향×3프레임)
    └── fonts/Galmuri11.woff2 · Galmuri11-Bold.woff2 · Galmuri9.woff2 · Galmuri7.woff2
```

---

## 6. 에셋과 출처

- **Character sprites**: [ぴぽや (Pipoya)](https://pipoya.itch.io/pipoya-free-rpg-character-sprites-nekonin) — *PIPOYA FREE RPG Character Sprites NEKONIN* (고양이·곰 32종, 96×128). `exports/saengka-online/assets/nekonin/` 에서 **원본 그대로 복사**해 사용하며 재배포하지 않습니다.
- **Font**: [Galmuri](https://quiple.dev/galmuri) (OFL, © quiple) — Galmuri 11 / 11-Bold / 9 / 7 4종을 `exports/saengka-online/assets/fonts/` 에서 복사해 로컬 번들로 포함
- **그 외 모든 그래픽**: 로비 아치·커튼·전구·레드카펫·스탠션, 무대·스크린·스포트라이트·트로피·연단, 의자, 드링크 바·컵 4종, 기프트 데스크·구디백, 방명록 보드, 포토월, 컨페티, 티켓·포토월 캔버스, 아이콘, UI = **HTML5 Canvas / CSS 코드로 직접 그림**. **AI 생성 이미지 0장**. 외부 배경 이미지 없음

---

## 7. 안정성 포인트

- `sw.js`: HTML·JS·CSS·JSON **network-first**(`cache:'no-cache'`) → 오프라인/실패 시에만 캐시 폴백, 이미지·폰트 cache-first. `register('./sw.js', { updateViaCache: 'none' })` + `?v=1.1` 쿼리. 오프라인 새로고침도 부팅 확인(테스트 완료)
- **`footY` 기준 Y-sort**: 의자 · 방명록 보드 · 포토월 · 연단 · 바 · 기프트 데스크 · 캐릭터/접속자가 발밑 기준으로 정렬되어 앞뒤 가림이 자연스러움
- 모든 Canvas 2D 컨텍스트에 `{ willReadFrequently: true }`
- 충돌: 걷기 가능 영역(무대·계단·본층) 합집합 + 고체(연단·의자 16석·바·데스크·보드) 원형 충돌, 막히면 가장 가까운 빈 자리로 보정
- localStorage/IndexedDB 예외 처리, 15초 타임아웃, 동일 값 스킵, 2초 스로틀, 방명록 무깜빡임, 시야 밖 이름표/말풍선 컬링
- 콘솔 에러·경고·`pageerror`·4xx/5xx **0건** (아래 검증)

---

## 8. 검증 결과 (v1.0)

로컬 서버 + Playwright(Chromium headless)로 검증했고, **모든 수치는 실제 실행 결과**입니다.

| 스위트 | 내용 | 결과 |
|---|---|---|
| 코어 플로우 ×3뷰포트 | **390×844 · 768×1024 · 1280×800** — 로비·3테마·4언어·아바타 32종 입장·키보드/탭 이동·걷기 흔들림/감쇠·좌석 `up` 앉기(버튼/탭)·수상 소감 말풍선+컨페티+스포트라이트·스크린 탭 발표·드링크 주문/마시기/재주문·웰컴 기프트 수령·포토월 PNG·방명록 작성/무깜빡임(DOM mutation 0 + 노드 재사용)·VIP 초대권 PNG·주최자 관리 4탭(행사·부문 CRUD/발표·기프트 업로드/허용 토글·JSON 백업/복원·초기화)·기프트 원본 저장 허용/차단·3테마 전환·저장 방지·가로 넘침 0·UI 겹침 0·콘솔 오류 0 | **314 PASS / 0 FAIL** |
| 실시간 온라인 (Firebase 모킹, 2인 A·B) | 방 생성(`awards/{code}`, kind `awards`, `saengka/` 미사용) · `?awards=CODE` 자동 입장 · 게스트 `⚙️` 숨김 · presence 닉네임/아바타 · 이동 2초 스로틀 + 280px/s 보간 · 말풍선 · 드링크(주문/75%) · 좌석(A5/B5) · 행사 정보·부문·발표·웰컴 기프트(`allowGiftDownload` + `assets/gift_image` assetref) · 컨페티 트리거 · 방명록 양방향 + 무깜빡임 · 멤버/링크 복사/나가기/코드 재입장 · **한도 초과(resource-exhausted) 친절 안내 + 로컬 모드 자동 폴백** · 콘솔 오류 0 | **53 PASS / 0 FAIL** |
| 견고성 | localStorage 차단 환경 · indexedDB 없음 환경 · 모든 모달 390 뷰포트 내부/가로 넘침 0 · 서비스 워커 등록/캐시(`?v=1.0` 포함)/오프라인 새로고침 부팅 | **23 PASS / 0 FAIL** |

**합계 390 PASS / 0 FAIL.** 콘솔 에러·경고·pageerror·4xx/5xx 모든 뷰포트에서 0건.

스크린샷: `downloads/online-awards-v1-shots/`
- `01_lobby_390.png` — 로비 (390)
- `02_stage_full_1280.png` — 무대·스크린·연단·트로피·방명록·포토월 (1280)
- `03_stage_confetti_390.png` — 연단 수상 소감 말풍선 + 컨페티 + 스포트라이트 (390)
- `04_ticket_390.png` — VIP 초대권(좌석 B5) (390)
- `05_drink_and_gift_390.png` — 드링크 도크(아메리카노 100%, 컵 든 캐릭터) + 웰컴 기프트(이미지·원본 저장 버튼) 좌우 합성 (390×2)
- `06_admin_awards_1280.png` — 주최자 관리 · 시상 부문 탭 (1280)

검증 스크립트: `/workspace/tmp/awards/test_core.py`, `test_online.py`, `test_robust.py`

### v1.1 검증 (2026-12-29 · 라이브 + 로컬)

- **라이브** `https://ssspsy02.github.io/online-awards/` — Playwright(Chromium headless) 390×844 · 1280×800: **39 PASS / 0 FAIL**
  - HTTP 200 · `window.Awards.version = '1.1'` · index 태그·실제 로딩 리소스 모두 `?v=1.1`(5개)
  - 콘솔 error/warning · pageerror · 4xx/5xx · requestfailed **0건**
  - 가로 넘침 0(문서·본문·모달 내부), 로비 `#lobbyInner` 스크롤 넘침 없음
  - 로비: 390×844 안내 문구 아래(407px) ↔ 트로피 꼭대기(490px) 간격 **83px, 겹침 없음** · 1280×800 간격 24px, 겹침 없음 · `.lobby-hint` `word-break: keep-all`, 한 줄 유지
  - VIP 초대권 모달: 390 폭 2줄 균형(`내 이름과 좌석이 찍힌 오늘 밤의` / `초대권 — PNG로 저장해 추억해 보세요`) — `요` 고아 줄바꿈 없음 · 1280 폭 1줄 · `word-break: keep-all` + `text-wrap: balance`
  - 서비스 워커: 등록·활성(activated)·컨트롤러 O · 캐시 `online-awards-awards-v2` 47개 항목, `?v=1.1` 자산 포함, `?v=1.0` 없음
- **로컬 회귀** (같은 v1.1 소스, 로컬 서버): 코어 **314 PASS / 0 FAIL**(390·768·1280) · 견고성 **23 PASS / 0 FAIL**(SW `awards-v2` / `?v=1.1` · 오프라인 새로고침 포함)
- 스크린샷: `downloads/online-awards-v1-1-shots/01_lobby_390.png`, `02_ticket_390.png`
- 검증 스크립트: `/workspace/tmp/awards-v11/live_verify.py`, `test_core_v11.py`, `test_robust_v11.py`

---

## 9. 범위 메모

- **v1.1 (2026-12-29)**: 새 공개 저장소 `ssspsy02/online-awards` 생성 → `main` 푸시 → GitHub Pages(`Deploy from a branch` → `main` / `(root)`) 활성화 → https://ssspsy02.github.io/online-awards/ 라이브(`built`). 무료(0원)만 사용했고 Firebase 콘솔 규칙 게시는 하지 않았습니다(사용자가 직접). 기존 `saengka-online` 등 다른 프로젝트 파일·저장소는 수정하지 않았습니다.
- **v1.0**:

- 이번 작업은 **로컬 완성본 + 검증**까지입니다. GitHub 새 저장소 생성·푸시·Firebase 프로젝트 생성·외부 게시·결제는 하지 않았습니다.
- Firestore 규칙 게시는 위 3번의 통합 `firestore.rules` 를 콘솔에 붙여넣는 것만으로 완료됩니다(무료 Spark, 결제 없음).
- 기존 `exports/saengka-online/`, `exports/myroom-coop-pwa/` 등 다른 프로젝트 파일은 수정하지 않았습니다.
