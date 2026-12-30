# 🏆 온라인 시상식 무대 (`online-awards`) v2.7

레드카펫 입장 로비 → **시상식 무대 & 관객석** 탑다운 도트 맵에서 함께 즐기는 독립 웹앱(PWA)입니다.
기존 `saengka-online`(생카)과 같은 방식이지만 **카페가 무대·관객석으로 바뀐** 별도 앱이며,
기존 프로젝트 파일은 하나도 수정하지 않았습니다. (읽기·에셋 복사만 함)
**굿즈·럭키드로우는 넣지 않았습니다.** (방문객 티켓 = 🎟️ VIP 초대권, 웰컴 기프트, 웰컴 드링크만)

- 버전: **v2.7**
- 라이브: https://ssspsy02.github.io/online-awards/ (GitHub 공개 저장소 `ssspsy02/online-awards`, GitHub Pages `main` / 루트)
- 코드 버전 쿼리: `?v=2.7` (HTML·JS·CSS 버전 엇갈림 방지)
- 서비스 워커 캐시: `online-awards-awards-v10` (`sw.js` `CACHE_VERSION = 'awards-v10'`, HTML/JS/CSS/JSON = network-first, 이미지·폰트·drumroll.mp3·award.mp3 = cache-first, `bgm.m4a` 는 pre-cache 제외·SW 미가로채기, 등록 시 `updateViaCache:'none'`)

### v2.7 변경 사항 (2026-12-30) — 🏆 공동수상(다중 수상자 선택)

사용자 지시(`[#20012]`): *"아 그리고 공동수상도 하게 상줄때 두명이상 선택할수있게 해주세요"* — `firestore.rules` · `firebase-config.js` 무변경(전용 Firebase `online-awards-c49bb` 그대로), 다른 프로젝트 무변경, 결제 없음.

1. **🏆 상 건네기 모달 — 체크박스 다중 선택(`app.js` `renderGiveAwardModal` · `styles.css` · `i18n.js` 4언어)**
   - 받는 사람 `<select>`를 **체크박스 칩 목록**(`#giveTarget` 그룹 — `🎤 무대 전체 (전원에게)` + `나` + 접속자 전원)으로 바꿔 여러 명을 동시에 고를 수 있습니다. **무대 전체 ↔ 개별 선택은 서로 배타**로 토글되고, 기본값은 기존과 같은 무대 전체입니다.
   - 선택 상태 안내(`#givePickedNote`): 1명 `선택: 이름` · 2명 이상 `🤝 공동수상 N명 — 망고 · 지좐 · 별이` · 무대 전체 `선택: 무대 전체`.
   - **1명 선택 = 기존 단독 수상과 동일**(화면·문구·트로피 1개·단독 fx). **2명 이상 = 공동수상**.
   - 신규 i18n 키(ko/en/ja/zh 대칭): `give.jointBadge` · `give.targetHint` · `give.picked` · `give.pickedJoint` · `toast.giveDoneJoint` · `toast.giveRemoteJoint` (+ `give.sub` · `give.target` · `give.note` 문구 보강).
2. **공동수상 페이로드·표시 (`app.js` `doGiveAward` · `playGiveFx` · `drawScreenBody` · `online.js` `serializeMeta`)**
   - `doGiveAward()` 호출 호환: `doGiveAward({ targetUids: [uid1, uid2], award, message })`(새 다중) · `doGiveAward({ targetUid, award, message })`(기존 단독) · `doGiveAward(award, uid, msg)` · `doGiveAward(award, [uid1, uid2], msg)`(위치 인자) 모두 지원.
   - `fx` 페이로드에 **`targetUids: [...]` · `targetNicks: [...]` · `joint`** 추가. 하위 호환을 위해 기존 필드도 유지: `targetNick = 닉네임 합성 문자열(' · ' 연결)`, `targetUid = targetUids[0] || ''` (무대 전체는 둘 다 빈 값·`무대 전체`).
   - **수상 스크린(맵 대형 스크린 · 무대 보기 캔버스)**: 공동수상은 부문명을 위로 올리고 **`🏆 공동수상` 배지 + 수상자 전원 이름**을 자동 줄바꿈·축소(`packWinnerNames` · `drawJointWinners`)로 표시 — 3~8명의 긴 이름도 잘림 0. 단독 수상은 기존 레이아웃 그대로(`🏆 이름` 한 줄).
   - **토스트·채팅 축하 공지·연단 말풍선·무대 보기 카드**: 모두 공동수상 표기와 전원 이름 표시 (`🏆 공동수상 · 베스트상 — 망고 · 지좐`, 카드 `🏆 공동수상 · 망고 · 지좐 · 별이`).
   - **수상자 캐릭터 연출**: `targetUids`의 **모든 캐릭터 머리 위 트로피**(`trophies[uid]`), 황금 컨페티, `assets/award.mp3` 재생은 1명일 때와 동일하게 전원에게 적용.
   - **결과 동기화**: `meta.result`에 `winner` 합성 문자열(최대 200자 보존, 기존 60자 슬래시 없음)과 **`winners` 배열**을 함께 저장하고 `online.js` `serializeMeta`도 그대로 실어 보냄 → 늦은 접속자·새로고침(로컬 저장 + `keys.meta`)에도 공동수상 결과 그대로 복원.
   - **권한**: 방장·지정 MC만 사용 가능(일반 관객은 버튼 숨김 + `doGiveAward` 배열 호출 포함 전부 `false`).
3. **버전**: `index.html` `?v=2.7` (5태그) · `app.js` `VERSION = '2.7'` · `sw.js` `CACHE_VERSION = 'awards-v10'` (`CORE_ASSETS` 도 `?v=2.7`) · `exports/online-awards.zip` + `.sha256` 재생성.

### v2.6 변경 사항 (2026-12-30) — 채팅 50개 핑퐁(무한 재정렬) 근본 수정 + 전용 무료 Firebase 프로젝트 분리

사용자 제보(`[#19957]`): *"시상식 이거 채팅기록 있자나 너무 많아서 그런지 막 왔다갔다해"* — 채팅 헤더가 `채팅 (50)` 인 상태에서 항목들이 고속으로 번갈아 재정렬/재렌더돼 글씨가 겹쳐 보였습니다. `firestore.rules` 의 **awards 보안 조건은 100% 그대로**, `online.js`·`i18n.js`·`styles.css`·다른 프로젝트는 **무변경**입니다.

1. **💬 채팅 50개 핑퐁(무한 재정렬) 근본 수정 (`app.js` `applyRemoteChat`)**
   - **원인**: `applyRemoteChat` 이 원격에 없는 **모든** 로컬 메시지(`missing`)를 다시 끼워 넣고, 클라이언트마다 다른 로컬 수신 시각(`_at`)으로 정렬한 뒤 `.slice(-50)` 했습니다. 채팅이 50개에 도달하면 클라이언트 A·B가 서로 다른 50개 슬라이스/순서를 갖게 되고, **내 메시지가 아닌 남의 메시지까지** `pending` 으로 판단해 `pushChat(chatLog)` 를 반복 호출 → Firestore `keys.chat` **무한 핑퐁 덮어쓰기** + 매 스냅샷마다 `renderChatPanel()` DOM 순서 뒤집힘(재현: v2.5 에서 2.6초 조용한 창에 클라이언트당 pushChat 8~10회 · 원격 keys.chat 쓰기 37회 · 채팅 DOM Mutation 800~1000건).
   - **수정 — 원격 순서 단일 기준**: 원격 배열(`list`)의 순서를 그대로 기준으로 삼아, `_at` 정렬을 제거했습니다(원격 항목끼리 순서가 뒤집히지 않음 · 기존 로컬 객체는 표시 시각 `_at` 유지용으로 재사용하고 내용은 원격 값을 따름).
   - **`evictedChatIds` (최대 300개 FIFO 캡)**: 50개 창(`CHAT_MAX = 50`) 밖으로 밀려난 메시지 ID를 기록해, 한 번 밀려난 옛 메시지가 다시 병합·재전송으로 되살아나지 않게 차단합니다.
   - **내 메시지만, 제한 횟수만 복구(`repair`)**: `pending` 재전송 대상은 **`c.uid === myUid`(내가 직접 보낸 메시지) + `!remoteIds[c.id]` + `!evictedChatIds[c.id]` + `now - c._at <= CHAT_REPAIR_MS`(15초) + `chatRepairTries[c.id] < 상한`** 인 경우로 엄격히 제한했습니다.
     - 상한은 **50개 창이 찬 상태에서 메시지당 최대 2회**(`CHAT_REPAIR_MAX_TRIES = 2`, 한 번 찬 상태에서 시도한 메시지는 2회로 고정해 창 길이가 잠깐 줄어도 되돌아가지 않음). 50개가 아직 안 찬 상태에서는 8명 동시 전송 합집합 수렴을 위해 회차 여유(최대 12회, 15초 창 안에서만)를 둡니다.
     - **남의 메시지·50개 밖으로 밀려난 메시지는 절대 재전송(`pushChat`)하지 않습니다.**
     - 재전송은 클라이언트마다 최소 500ms 간격(`online.js` 350ms 디바운스가 끝나 실제 쓰기가 나간 뒤에만 시도) · 최신 목록으로 디바운스 교체(낡은 목록이 뒤늦게 덮어쓰는 것 방지) · `leaveRoom`/다른 방 이동 시 `evictedChatIds`·`repairTries` 초기화.
   - **DOM 안전장치**: `renderChatPanel()` 은 실제 새 메시지·내용 변경(`changed || fresh`)이 있을 때만 호출되고 `chatPanelSig` 비교로 같은 50개가 반복돼도 `insertBefore`/`scrollTop` 을 건드리지 않습니다(같은 50개 스냅샷 반복·`ts` 만 바뀐 스냅샷에서 DOM Mutation 0건 실측).
   - **검증 (`test_chat50_pingpong.py`, 8명 · Firebase 모킹 · 규칙 대조 브로커)**: 8명 × 8파도 = 64건 동시 전송(누적 78건 > 50) 후 정착 → **조용한 창 2.6초에 추가 pushChat 0회 · keys.chat 원격 쓰기 0회 · 채팅 DOM Mutation 0건**, 8명 전원 **채팅 50개 · 순서 100% 동일(id 배열 완전 일치)·원격 문서와 동일**, 만석 상태 동시 전송 8건의 재전송 시도 **메시지당 최대 2회 이하**. 8명 동시 전송 1파도 8건·2명 0/200/350ms 간격 6건 모두 전원 보존(유실 0). `test_8p_online.py` 57 PASS · 나머지 회귀 전부 0 FAIL.
2. **🔥 전용 무료 Firebase 프로젝트로 분리 (`online-awards-c49bb`)** — 사용자가 새로 만든 전용 무료 Spark 프로젝트(`#20088`, `#20123`)
   - `firebase-config.js`: `projectId: "online-awards-c49bb"`(authDomain `online-awards-c49bb.firebaseapp.com` · storageBucket `online-awards-c49bb.firebasestorage.app` · messagingSenderId `411369276556` · appId `1:411369276556:web:3f749c6a7b48b7a47227a9`)로 교체. 온라인 생카(`saengka-online`)와 무료 일일 한도(읽기 5만/쓰기 2만)를 나눠 쓰지 않습니다. **`exports/saengka-online/` 은 무변경.**
   - `firestore.rules`: 전용 프로젝트 `online-awards-c49bb` 용 **`awards/{roomCode}` 단독 규칙 파일**로 정리(주석 포함 · `awards` 보안 조건은 기존 통합본과 100% 동일 · `saengka/` 블록 없음).
3. **버전**: `index.html` `?v=2.6` (5태그) · `app.js` `VERSION = '2.6'` · `sw.js` `CACHE_VERSION = 'awards-v9'` (`CORE_ASSETS` 도 `?v=2.6`) · `exports/online-awards.zip` + `.sha256` 재생성.

### v2.5 변경 사항 (2026-12-30) — 8인 실전 전수점검에서 발견한 실제 버그 3건 최소 수정

8인(주최자 + 부사회자 MC + 일반 관객 6명, 시계 −120s/+180s 혼합) 실전 시나리오·정적 점검에서 **재현 가능한 버그 3건**을 찾아 최소·안전하게 고쳤습니다. `firestore.rules` · `online.js` · `i18n.js` · `styles.css` 는 **무변경**입니다.

1. **💬 동시 채팅 유실 복구 (`applyRemoteChat` 재전송 규칙)** — 8인 실전에서 발견
   - **원인**: 채팅은 `keys.chat` 배열 **전체를 덮어쓰기**(마지막 쓰기 승리)로 저장하는데, `applyRemoteChat` 은 원격에 없는 내 메시지 중 **"가장 최신 원격 메시지보다 오래된" 것을 다시 올리지 않았습니다.** 그래서 두 사람이 비슷한 시각에(또는 8명이 동시에) 보내면 늦게 쓴 쪽이 앞 메시지를 덮어써 **원격 문서에서 메시지가 사라졌습니다.** 재현(수정 전): 8명 동시 전송 → 문서에 1건만 남고 클라이언트별 1~3건; 2명이 0·200·350ms 간격으로 보내도 문서에 1건만 남음(보낸 사람 화면에는 남지만 다른 사람·늦은 접속자에게는 유실).
   - **수정**: `applyRemoteChat` 에서 원격에 없는 내 메시지가 **최근 15초(`CHAT_REPAIR_MS`) 안에 보낸 것**이고 아직 50개 창 안에 남아 있으면 다시 올려, 각 클라이언트가 자기 메시지를 복구하며 **합집합으로 수렴**하게 했습니다. (50개 밖으로 밀려난 오래된 메시지는 `chatLog` 에서 빠져 되살아나지 않음)
   - **검증**: 8명 동시 전송 → 8명 전원 + Firestore 문서 모두 8건 수렴(유실 0). 2명 간격 0·100·200·350·500·800·1200ms 모두 2건 수렴.
2. **🚪 다른 방의 옛 `screenSeq` 가 새 방 화면을 막던 재입장 게스트 버그** — v2.4 `screenSeq` 가드의 회귀
   - **원인**: 게스트의 localStorage `awards_v1_meta` 에 **이전 방에서 받은 높은 `screenSeq`**(예: 4)가 남아 있는데 새 방(또는 방이 새로 만들어진 방)의 `screenSeq` 가 더 낮으면(예: 1), v2.4 의 "낡은 스냅샷 무시" 가드가 **새 방의 현재 화면 스냅샷을 낡은 것으로 오인해 차단**했습니다. 그 게스트는 새 방에 입장했는데도 **옛 방의 발표/수상 화면을 계속 표시**했습니다. 재현(수정 전): 옛 방 seq 2(최고의 순간 상) → 새 방 seq 1(따뜻한 한마디 상) 입장 후 게스트 화면이 옛 방 상태(seq 2·최고의 순간 상) 그대로.
   - **수정**: `onOnlineStatus` 에서 **방 코드가 바뀐 게스트(uid≠owner)** 의 진입 시 `meta.screenSeq=0` 과 화면 상태(`screenMode`·`result`·`announce`·`cursor`·`screenFlash`)를 초기화한 뒤 방의 첫 스냅샷을 그대로 받습니다. (주최자는 로컬 메타가 원본이므로 건드리지 않음 · `leaveRoom` 후 재입장·다른 방 이동 모두 해당)
   - **검증**: 옛 방 seq 4 → 새 방 seq 1 재입장 게스트가 새 방 현재 화면 정확히 수신 + 이후 전환도 정상 추종. 같은 방 내 MC 연속 클릭 깜빡임 방지(v2.4)는 그대로 유지(회귀 0).
3. **😊 감정표현 말풍선이 presence 스냅샷에 덮이던 문제 (`onPeersUpdate`)**
   - **원인**: 감정표현 fx 는 도착 즉시 상대 말풍선을 띄우지만(`applyReactionFx`), 상대의 presence 반영은 최대 2초 스로틀입니다. 그 사이 도착한 **빈/옛 presence 스냅샷**이 말풍선을 지워, 8명이 동시에 감정표현하면 일부(재현: 2/7명)의 말풍선이 화면에서 사라졌습니다(2초 뒤 presence 가 따라오면 다시 뜸).
   - **수정**: `onPeersUpdate` 에서 **빈 presence 말풍선은 방금(2.5초 이내) fx 로 띄운 말풍선을 지우지 않게** 보호했습니다. (새 채팅 등 비어 있지 않은 말풍선은 종전처럼 즉시 반영)
   - **검증**: 8명이 감정표현 8종을 동시에 → 8명 전원이 나머지 7명 버블까지 정확히 수신. 무대 보기 배지·6초 만료·채팅 말풍선 동작 회귀 0.
4. **버전**: `index.html` `?v=2.5` (5태그) · `app.js` `VERSION = '2.5'` · `sw.js` `CACHE_VERSION = 'awards-v8'` (`CORE_ASSETS` 도 `?v=2.5`) · `exports/online-awards.zip` + `.sha256` 재생성.
5. **마이너 참고(미수정 · 8인 시나리오 영향 없음)**: ① `joinRoom` 정원 확인의 active 카운트가 원격 `ts` 와 내 시계를 비교해 시계가 −120초 뒤진 기기는 정원(10) 계산에서 빠짐(실제 초대는 10명 미만이라 무해) ② `appliedFxIds`·`chatSeenIds` 는 세션 동안 id 만 누적(항목당 수십 B) ③ `i18n.js` `toast.speech` 중복 키(4개 언어 동일 값, v2.1 수상소감 버튼 제거 잔여) ④ 같은 사람이 스냅샷 간격 안에 감정표현→던지기를 연달아 하면 `keys.fx.<uid>` 슬롯 1개라 먼저 이벤트가 유실될 수 있음 ⑤ 같은 좌석에 두 사람이 앉으면 겹침(좌석 예약 기능 없음).

### v2.4 변경 사항 (2026-12-30)

1. **🏆 상 수령(상 건네기·수상) 효과음 = 실제 수상 MP3 (`assets/award.mp3`)** — 사용자 요청(`[#19523]`): *"상 딱 받았을때 효과음 이걸로해줘"*
   - 사용자가 첨부한 MP3(`AudioCutter_myinstants2-5865fbb75d0c4f1c818f4b13cbdb336d.mp3` · **4.164초 · 48kHz stereo · 115,420 B (113KB)**)를 **재인코딩 없이 원본 그대로** `assets/award.mp3` 로 복사했습니다(SHA-256 동일).
   - `<audio id="awardAudio" src="./assets/award.mp3" preload="none" playsinline>` 를 추가하고, **상 건네기(수여/수상) 이벤트**(`give` · 레거시 `award`) 발생 시 기존 Web Audio 합성 3음 팡파르+차임+박수 대신 **`assets/award.mp3` 를 모든 접속자 화면에서 1회 재생**합니다(볼륨 **0.70** · `drumroll.mp3` 0.65와 어울림).
   - **기존 `🔊/🔇` SFX 토글(`awards_v1_sfx`) 연동**: 음소거면 호출·재생 0, 재생 중에 끄면 즉시 정지.
   - **겹침 방지**: 두구두구 드럼롤이 아직 울리는 중에 상 건네기가 일어나면 `drumroll` 을 먼저 **정지(pause) + `currentTime=0`** 시킨 뒤 `award.mp3` 를 재생하고, 반대로 드럼롤이 시작될 때는 `award.mp3` 를 먼저 정지합니다. 연속 수상·빠른 재수여는 `currentTime=0` 부터 깔끔하게 다시 재생.
   - **실패/차단 폴백**: `NotAllowedError`(자동재생 차단)·`NotSupportedError`·파일 오류 시 **콘솔 에러 0건**으로 기존 합성 팡파르(`sfxFanfareFull`)로 조용히 폴백(호출 카운트 이중 증가 없음). 차단은 다음 수상에서 다시 MP3 시도, 미지원은 바로 합성.
   - 113KB 로 가벼워 `sw.js` pre-cache 에 포함(오프라인에서도 재생 · cache-first, `drumroll.mp3` 와 같은 정책).
2. **📱 부사회자(지정 MC) 스크린 클릭 깜빡임 근본 수정 (`meta.screenSeq`)** — 사용자 제보(`[#19541]`): *"부사회자… 스크린 클릭해서 넘길때마다 이전것과 다음것 글씨가 왔다갔다 깜빡거려. 주최자눈엔 잘보인대."*
   - **원인**: 부사회자(비주최자 게스트)는 `keys.meta` 쓰기 권한 경로가 아니라 **낙관적 로컬 전환 + `keys.fx.<uid>` 이벤트**로 방장에게 알리고, 방장이 700ms 디바운스(`pushMeta`)로 `keys.meta` 를 써서 되돌려 보냅니다. 이때 **이미 지나간 이전 전환의 스냅샷**이 늦게 도착하면 게스트의 `applyRemoteMeta` 가 그대로 덮어써서 화면이 한 번 되돌아갔다가 다음 스냅샷에 다시 앞으로 가는 **핑퐁(깜빡임)**이 생겼습니다(모바일 지연·기기 시계 차이로 `announce.ts` 가 달라 같은 내용도 dedupe되지 않았고, `cursor` 까지 되돌아가 다음 클릭이 같은 부문을 반복하기도 했습니다). 방장은 원격 메타를 무시(`isHostOrOpen`)하므로 증상이 없었습니다.
   - **수정**: 화면 전환의 **단조 증가 순서 번호 `meta.screenSeq`** 를 추가했습니다(`announce` · `give` · `resetScreen` 마다 +1, `keys.meta.screenSeq` 로 동기화, fx 에도 `seq` 포함).
     · `applyRemoteMeta` 는 **원격 `screenSeq` 가 내 화면보다 낮으면(낡은 스냅샷) 화면 상태(`screenMode`·`announce`·`result`·`cursor`·`currentAward`·`slideIndex`)를 돌리지 않고**, 행사 정보·부문 목록·스크린 설정 등 나머지만 반영합니다.
     · 방장이 부사회자의 fx 를 받을 때는 **보낸 사람의 `seq` 를 그대로 채택**(재증가 없음)하고 `announce.ts` 도 보낸 사람의 ts 를 유지해 같은 전환이면 불필요한 덮어쓰기가 생기지 않습니다.
     · `firestore.rules` **무변경**(기존 규칙 그대로, 새 필드는 `keys.meta` 안).
3. **🖥️ PC가 다른 창을 쓰는 동안 사라지던 캐릭터 수정 (presence `away` · 유지 시간 상향)** — 사용자 제보(`[#19552]`): *"모바일눈에 pc쓰는사람이 다른창을 잠시 쓰고있으면 그 pc쓰는 사람의 캐릭터가 사라져보이더라고. 그사람이 다시 시상식 창을 사용하면 다시 나타나보여."*
   - **원인**: PC가 다른 창으로 가면 `visibilitychange(hidden)` → 하트비트를 멈추고(`document.hidden` return) 이전에는 presence 를 25초(`STALE_MS`) 뒤 유령으로 판정 → 모바일에서 그 사람이 사라졌고, 돌아와 하트비트가 재개되면 다시 나타났습니다.
   - **수정**: 창을 내려도 **presence 를 지우지 않고**, 숨긴 시점에 **`away: true` 마지막 하트비트 1회**를 보내며, 하트비트는 숨김 상태에서도 계속 시도합니다(브라우저 스로틀로 1분에 1회 정도).
     · `STALE_MS` **25초 → 120초**(일반), `away` 표시가 있는 피어는 **`AWAY_STALE_MS` 10분**까지 유지. 실제 퇴장은 `leaveRoom()`·`pagehide` 로 즉시 삭제되므로 정상 퇴장에는 영향 없음.
     · **v2.0의 로컬 수신 시각(`presenceSeen`) 기준 시계 오차 방어는 그대로 유지**(원격 ts 비교 안 함). 창으로 돌아오면 `away:false` 로 즉시 재전송.
4. **버전**: `index.html` `?v=2.4` (5태그) · `app.js` `VERSION = '2.4'` · `sw.js` `CACHE_VERSION = 'awards-v7'` · `exports/online-awards.zip` 재생성 + `.sha256` 갱신.

### v2.3 변경 사항 (2026-12-30)

사용자 요청(`[#19398]`): *"좋은데 다른 테마는 그냥 없애버리자. 그리고 이 사이트 들어가자마자 브금(+제어버튼) 나오는게 더 좋을거같아."*

1. **🎨 기본(로열 골드 · 레드·골드) 테마 단일 고정 — 다른 테마 제거**
   - 로비의 테마 선택 칩 3개(`#lobbyThemes` · `.theme-choice`)와 상단 HUD·로비의 `🎨` 테마 버튼(`#themeBtn` · `#lobbyThemeBtn`), 테마 선택 팝업(`#themePop`)을 **모두 제거**했습니다. 상단 HUD 버튼이 하나 줄어(8→7개) 여백이 더 시원해졌습니다.
   - 기존 저장값 `awards_v1_theme` 에 무엇이 들어 있든(`'velvet'` · `'midnight'` · `'blue'` · 빈값), 백업 JSON의 `theme`, 외부에서 넘어온 `remoteMeta.theme`, `Awards.setTheme('...')` 호출까지 **전부 무시하고 항상 기본 테마(`royal`)로만 렌더**합니다. `html[data-theme]` 는 항상 `royal` · `:root` 기본 변수도 로열 골드와 동일하게 묶어 안전 처리(콘솔 에러 0).
   - 타 테마 CSS 변수(`velvet` · `midnight`) · Canvas 팔레트 2종 · `.lobby-themes`/`.theme-choice` 스타일 · 4개 언어의 테마 i18n 키(`lobby.themeGroup` · `theme.*` · `pop.themeTitle` · `hud.theme`)를 정리했습니다. **기본 로열 골드 변수·스타일·`PALETTES.royal` 은 100% 보존**(값 변경 0).
2. **🎵 로비(첫 화면)부터 내장 BGM 자동 재생 시도 + 로비 제어 버튼**
   - 사이트에 들어가 **로비 단계에서 바로** `bgmAudio.play()` 를 시도합니다(`builtinBgmBoot()` · `awards_v1_bgm` ON일 때만 · `loop=true` · 볼륨 `0.28` · `assets/bgm.m4a`).
     - 브라우저가 자동재생을 허용하면 로비가 뜨자마자 바로 흘러나오고(`--autoplay-policy=no-user-gesture-required` 환경에서 확인),
     - 모바일·데스크톱 정책으로 차단(`NotAllowedError`)되면 **콘솔 에러 0건**으로 조용히 대기(`blocked++`, `needGesture=true`, `unavailable=false`)하다가 **로비의 `🎵 BGM` 버튼 · 화면(캔버스) · `🎟️ 시상식 입장하기` 버튼의 첫 터치 1번에 즉시 재생**됩니다(pointerdown/touchstart/keydown/click 첫 제스처 훅 + 1회 재시도 가드).
     - 사용자가 `awards_v1_bgm=false` 로 꺼 둔 기기에서는 부팅 시 재생을 시도하지 않으며, 새로고침·터치가 있어도 자동 재생하지 않습니다(기기별 독립 음소거).
   - **로비 `🎵 BGM` 제어 버튼**(`#lobbyBgmBtn` · 로비 우상단 `🌐` 왼쪽 · 알약형 라벨 `🎵 BGM` + 상태 점): ON/OFF 토글, 재생 중엔 점이 초록빛으로 맥박침(`bgm-playing` · `data-bgm-playing=1` · `aria-pressed`). 맵 상단 HUD `🎵` 버튼과 **같은 `awards_v1_bgm` 상태를 공유**해 어느 쪽을 눌러도 두 버튼의 표시가 즉시 함께 바뀝니다. 로비 버튼도 `pointerdown` 제스처 훅에서 제외해 "첫 클릭 = 재생 시작, 다음 클릭 = OFF" 로 동작합니다.
   - v2.2 기능은 그대로 보존: YouTube 열림 시 자동 `pause()` → 닫힘 시 복귀, `assets/drumroll.mp3` 두구두구, 기본 스크린 = 행사 정보 메인, 유튜브 미니 플레이어 생카 스타일 `186×105`, `Soon's BGM` 출처 표기.
3. **버전**: `index.html` `?v=2.3` (5태그) · `app.js` `VERSION = '2.3'` · `sw.js` `CACHE_VERSION = 'awards-v6'` · `exports/online-awards.zip` 재생성 + `.sha256` 갱신.

### v2.2 변경 사항 (2026-12-30)

1. **🎵 내장 배경음악(BGM) — `assets/bgm.m4a` (3분 40초 · 끊김 없는 반복재생)**
   - 사용자가 직접 전달한 BGM(`Soon's BGM (길순의 방송BGM)` · 시상식 BGM (방송용/저작권 없는 BGM), https://youtu.be/Zg9N0aG4MNc)을 `ffmpeg -vn -c:a copy` 로 내장 `mjpeg` 커버만 제거해(M4A AAC 44.1kHz stereo · 219.939s · 3,558,037 B) `assets/bgm.m4a` 로 배치했습니다.
   - `<audio id="bgmAudio" src="./assets/bgm.m4a" loop preload="none">` — `loop = true` 로 끝까지 재생되면 끊김 없이 자동 반복, 기본 볼륨 **0.28**(효과음과 자연스럽게 어우러짐).
   - **사용자 터치 정책**: 로드 직후에는 재생/요청하지 않고(제소스 0), **첫 사용자 제스처(클릭·터치·키)** 때 자연스럽게 시작을 시도합니다. `NotAllowedError`·미지원 시 콘솔 에러 0건으로 조용히 대기했다가 다음 터치에서 재시도합니다.
   - **상단 HUD 🎵 BGM 토글**(`#bgmBtn` · 🔊 SFX 토글과 **완전 독립**, 재생 중엔 우하단 상태 점이 초록빛) · `localStorage` `awards_v1_bgm` 에 ON/OFF 기억. 사용자가 직접 끈 뒤에는 새로고침·터치가 있어도 자동 재생하지 않습니다.
   - **오디오 겹침 방지**: `📺 무대 보기`의 YouTube · `🎬 영상 창` · 유튜브 미니 플레이어가 떠 있는 동안 자동 `pause()` → 닫히면(BGM ON 상태일 때) 자연스럽게 `play()` 복귀. 메인 화면/제목 화면의 무대 보기는 영향을 주지 않습니다.
   - 오프라인일 땐 3.5MB 스트리밍 요청을 보내지 않고 대기(연결 복귀 시 재개). `sw.js` pre-cache 및 SW fetch 가로채기에서 제외해 초기 로딩 지연 0 · Range 스트리밍은 브라우저가 직접 처리.
   - **출처 표기**: 로비 하단 크레딧 줄 · `⚙️ 관리 → 데이터` 탭 하단 · 4개 언어 `i18n.js`(`credit.bgmLabel`/`credit.bgmTitle`/`music.*`) 대칭 반영 — `BGM: Soon's BGM (길순의 방송BGM) · 시상식 BGM (방송용/저작권 없는 BGM)` (`https://youtu.be/Zg9N0aG4MNc`).
2. **🥁 두구두구 발표 = 실제 드럼롤 MP3 (`assets/drumroll.mp3` · 사용자 제공 SFX)**
   - `두구두구` 발표(`announce`)에서 기존 합성 12타 드럼롤 대신 **사용자 제공 MP3**(5.948s · 48kHz stereo · 144,220 B)를 재생합니다. 재생 전 `currentTime = 0` 리셋 · 볼륨 **0.65**.
   - `🔊/🔇` SFX 토글(`awards_v1_sfx`)을 그대로 따릅니다(OFF 면 재생·호출 없음, 재생 중에 끄면 즉시 정지). 재생 실패/차단(`NotAllowedError`)·미지원(`NotSupportedError`) 시 콘솔 에러 0건으로 **기존 합성 드럼롤로 조용히 폴백**합니다(호출 카운트 이중 증가 없음).
   - 141KB 로 가벼워 `sw.js` pre-cache 에 포함(오프라인에서도 재생) · Range 206 부분 응답은 cache.put 하지 않도록 보강.
3. **🔄 기본 스크린 = 행사 정보 메인 화면 (`meta.screenMode`)**
   - `🔄 기본 스크린` / `🔄 첫 메인화면`(상 건네기 모달 · 🎛️ 스크린 조작 · 무대 보기)을 누르면 첫 시상 부문으로 돌아가지 않고, **`행사 정보`에 입력한 메인 화면만** 표시됩니다: `★ AWARDS NIGHT ★` · **행사 제목** · **부제** · **날짜** · **현재 무대 스크린 문구**(`meta.screenLine`, 예: `야르`, 비어 있으면 생략).
   - **상 이름·후보·수상자는 절대 표시하지 않습니다.** 두구두구 발표(①-c) · 수상 결과 고정(①/①-b) 화면에서만 보이고, `🔄 기본 스크린` 을 누르면 즉시 사라집니다.
   - 상태 플래그 **`meta.screenMode`** (`'main'` = 행사 정보 메인 / `'award'` = 부문 발표·수상 고정)를 `keys.meta` 로 **온라인 방 모든 접속자·늦은 접속자에게 동일하게 동기화**(`online.js` `serializeMeta` 포함, `normalizeMeta` 가 result/announce 로부터 일관되게 도출). 방 생성 직후·리셋 직후 기본값은 `'main'`.
   - 부수 정리: `meta.screenLine` 을 발표/수상/부문 편집이 덮어쓰던 버그 수정(이제 행사 정보 전용) · `defaultMeta().screenLine = ''` · 무대 보기 카드도 메인 모드에선 행사 정보만 표시 · 상단 HUD 둘째 줄은 메인 모드에서 행사 부제 · `🎛️ 스크린 조작` 현재 상태 줄에 `🏠 행사 정보 메인 · 제목` 표시 · 다음 `두구두구` 는 다시 0번 부문부터.
4. **🎬 유튜브 미니 플레이어 — 생카(`saengka-online`) 스타일로 개편**
   - 작은 64×36 pip(테두리 둥글림·힌트 오버레이) 때문에 모바일에서 빨간 `▶` 가 눌리지 않던 문제 수정 → **186×105 (16:9 ≥ 160×90) iframe 을 그대로 노출**(`overflow:hidden`/`border-radius`/오버레이 없음 · `elementFromPoint` 중앙이 iframe).
   - 그 아래 **1줄 컨트롤 바**: `🎵 유튜브 스크린` + `▲/▼` 접기/펼치기 + `↗` 크게 보기(🎬 영상 창 모달) + `✕` 닫기. 첫 `▶` 안내는 영상 위가 아닌 바 아래 별도 줄로 옮겨 iframe 을 가리지 않음.
   - 위치는 **상단 HUD 바로 아래 왼쪽**(`top: 62px · left: 10px`) — 390/768/1280 모두 HUD·조이스틱·하단 도크·맥락 버튼과 겹침 0.
   - 접으면 `display:none` 없이 **작은 가시 pip(56×32)** 로 줄여 iframe 렌더·재생 유지(컨트롤 바는 그대로).
5. **버전**: `index.html` `?v=2.2` (5태그) · `app.js` `VERSION = '2.2'` · `sw.js` `CACHE_VERSION = 'awards-v5'`.

### v2.0 변경 사항 (2026-12-30)

1. **모바일 가상 조이스틱 + "모바일에서 상대가 안 보이던 버그" 근본 수정**
   - 좌하단 아날로그 **가상 조이스틱**(8방향 자유 이동 · 아날로그 세기 · 데드존 0.18)을 추가했습니다. 터치/모바일 뷰포트(`pointer: coarse` 또는 폭 ≤ 900px)에서 자동 표시되고, 조이스틱 위 🎮 토글로 켜고 끄며(설정 `awards_v1_joy` 기억) 기존 탭 이동·WASD/방향키와 충돌 없이 병행 동작합니다. 조이스틱이 보일 때 가운데 맥락 버튼(`🧍 일어나기` · `📺 무대 보기`)이 조이스틱을 피해 오른쪽에 놓이도록 `body.has-joy` 레이아웃을 적용했습니다.
   - **버그 원인 (online.js · app.js)**: (a) 접속자 신선도 판정이 *상대의 `ts`와 내 `Date.now()`의 차이*(`now - ts > STALE_MS`)여서 **휴대폰 시계가 PC보다 25초 이상 뒤처지면 상대가 안 보이고**(서버 시계가 앞선 방장은 그 접속자를 유령으로 보고 주기적으로 삭제까지 했습니다), (b) 이펙트(부문 발표 컨페티·연단 자막)도 `Date.now() - fx.ts`가 `0~20초`일 때만 실행해 **기기 시계가 어긋나면 모바일에서 통째로 무시**됐으며, (c) 상대 말풍선 만료(`now - bubbleAt < 6000`)도 원격 시계를 그대로 비교했습니다.
     → **수정**: presence 신선도를 **"그 접속자의 값이 바뀐 걸 내가 마지막으로 목격한 로컬 시각"(`presenceSeen`) 기준**으로 바꾸고, 이펙트는 **원격 ts 대신 새 이벤트 id가 들어온 로컬 수신 시점**에 바로 실행(첫 스냅샷은 재생 안 함), 말풍선은 **로컬 수신 시각(`bubbleRecvAt`)** 기준 6초, 채팅/수상 소감 정렬·시각도 전부 로컬 수신 시각(`_at`) 기준으로 통일했습니다. 또 내 presence가 방 문서에서 사라지면(다른 기기 시계 오차로 정리됐거나 숨김 처리 등) 2.5초 간격으로 **자동 복구 재전송**합니다.
     (v1.1 소스로 같은 모의 환경에서 재현: 모바일 시계 −120초 → PC 호스트가 그 손님을 보지 못함, 모바일 시계 ±30~120초 → 부문 발표 컨페티 0회. v2.0에서는 둘 다 정상 — 아래 검증 참고)
2. **좌석 착석 시 `[📺 무대 보기]` + 무대 대형 스크린 확장·미디어 연동**
   - **모든 좌석**(A1~A8 · B1~B8)에 앉으면 `🧍 일어나기` 옆에 `📺 무대 보기` 버튼이 뜹니다. 누르면 오버레이 뷰가 열립니다: 상단에 **무대·대형 스크린·연단**(같은 Canvas 렌더를 680×470 영역으로 확대) + 아래 **대형 미디어 화면**(확장) + 현재 발표 중 수상 부문 카드 + 던지기/감정표현/상 건네기 빠른 버튼 + `무대 보기 닫기`.
   - `⚙️ 관리 → 무대 스크린` 탭(주최자 전용, 온라인 동기화 `keys.meta.screen`):
     - **YouTube**: `watch?v=` · `youtu.be/` · `shorts/` · `live/` · `youtube-nocookie.com/embed/...` 모두 파싱 → `https://www.youtube-nocookie.com/embed/{id}?mute=0&rel=0&playsinline=1` iframe + 각자 첫 터치 안내(`▶ 화면을 한 번 눌러 재생하세요`, iframe을 누르면 사라짐)
     - **Google Slides**: 공유 링크(`docs.google.com/presentation/d/…/edit`)를 자동으로 `/embed` 주소로 변환해 iframe 임베드
     - **이미지 슬라이드**: 여러 장 업로드(최대 15장 · 자동 압축으로 950KB 안전선 준수) → 각 이미지는 `awards/{roomCode}/assets/slide_0, slide_1…` 서브컬렉션에 분리 저장(`assetref:` 참조) + **방장·MC의 `◀ 이전 / 다음 ▶` 슬라이드 번호 실시간 동기화**(`keys.meta.screen.slideIndex` 부분 업데이트 — 방장이 바꾸면 게스트 전체에, MC가 바꾸면 방장도 채택)
     - **Discord**: 보안 정책상 iframe 불가 → 초대/채널 링크(`discord.gg` / `discord.com`) 저장 → 무대 스크린(무대 보기) 하단에 **`🎧 디스코드 열기`** 원탭 버튼(`target=_blank rel=noopener`)
   - 맵의 대형 스크린(Canvas)도 현재 모드를 반영합니다: 이미지 슬라이드 그림 + `3 / 8` 배지, YouTube/Google Slides/Discord 아이콘 안내, 발표/수여 시 황금 플래시 배너.
3. **`[🎤 수상 소감 말하기]` 직접 입력 + `[💬 채팅]` 패널**
   - 연단의 `🎤 수상 소감 말하기` 는 이제 **직접 입력하는 팝업**(기본 멘트로 비워 보내기 가능, Enter 전송)을 띄우고, 입력한 문장이 캐릭터 위 큰 말풍선 + **무대 자막** + **실시간 채팅 로그(🏆 수상 소감 배지)** + 컨페티/스포트라이트로 **접속자 전원에게** 표시됩니다(`keys.chat` kind `speech`).
   - 하단 `💬` 버튼으로 **채팅 패널**을 접고 펼칩니다. 말풍선과 별개로 기록이 남아 놓친 대화를 볼 수 있고(최근 **50개** 상한, `keys.chat` 실시간 동기화, id 합집합 병합, 기존 노드 재사용 **무깜빡임** 렌더링), 닫혀 있으면 안 읽음 배지(`#chatUnread`)가 쌓입니다.
4. **빠른 감정표현 8종(이모지 + 한마디 + 살짝 통통)**
   - `🖕 이의있음!` `🫶 사랑해~` `👏 축하해~` `👍 좋은데?` `👎 우~` `🎉 대박!` `😲 어머나!` `😄 ㅋㅋㅋ` — 누르면 말풍선에 이모지+문구가 뜨고 캐릭터가 짧게 두 번 통통(360ms · 6px) 튀며 `keys.fx.<uid>` 로 전원에게 동기화됩니다. 바는 `😊` 버튼으로 접기/펼치기 가능(컴팩트 34px 높이, 하단 도크 높이 `--dock-h` 를 JS로 측정해 맥락 버튼·드링크 도크가 항상 위에 뜸).
5. **관객석 → 무대 꽃·토마토 던지기**
   - `💐 꽃 던지기` / `🍅 토마토 던지기`(하단 바 + 무대 보기) → 내 캐릭터에서 무대로 **포물선 비행 + 톡 터지는 연출**, `keys.fx.<uid>` kind `throw` 로 실시간 동기화, **600ms 쿨타임**으로 쓰기 폭탄 방지. 꽃다발·토마토·터짐은 전부 Canvas 도형.
6. **🎤 사회자(MC) 지정 + `[🏆 상 건네기]`**
   - 방장이 `👥` 접속자 목록에서 **`🎤 MC 지정 / MC 해제`**(`keys.meta.mcUids` 동기화). 방장은 기본 MC이며, 이름표(Canvas `🎤MC` 골드 배지)와 접속자 목록에 `🎤 MC` 로 표시됩니다.
   - MC가 할 수 있는 것은 **`🏆 상 건네기`** 와 무대 보기의 **슬라이드 넘기기**뿐입니다. ⚙️ 관리(설정·초기화 등)는 MC에게 열리지 않으며(버튼 숨김 + `pushMeta` 호스트 전용 가드), 메타를 바꿔도 방에 반영되지 않습니다.
   - `🏆 상 건네기`: **대상자(체크박스 다중 선택 — v2.7 공동수상 · 무대 전체 / 나 / 접속자)** + 시상 부문(등록 부문 선택 또는 직접 입력) + 축하 한마디 → **대형 스크린 황금 발표 플래시 + 황금 컨페티 + 대상자 머리 위 🏆 배지 + 채팅 로그 🏆 축하 공지 + 토스트**가 실시간 동기화됩니다(`keys.fx.<uid>` kind `give` + `keys.chat` kind `award`). 2명 이상을 고르면 `🏆 공동수상` 배지와 함께 전원 이름이 표시되고 대상자 전원에게 트로피·컨페티·`award.mp3`가 적용됩니다.

### v2.1 변경 사항 (2026-12-30)

1. **🔊 Web Audio 합성 효과음 (외부 오디오 파일 0 · 저작권 0 · 오프라인 OK)**
   - 순수 브라우저 **Web Audio API**로 그 자리에서 합성합니다. 상단 HUD `🔊/🔇` 버튼(`awards_v1_sfx` localStorage 저장, 기본 ON)으로 음소거를 켜고 끕니다. 볼륨은 전체 게인 0.85 × 개별 엔벨로프(≈0.1~0.2 이하).
   - **💐 꽃 던지기**: 상승 스윕(휙~) + 도착 시 반짝 차임 / **🍅 토마토 던지기**: 상승 스윕 + 도착 시 저역 통과 노이즈 퍽!
   - **감정표현 8종** 각각 다른 소리: `🖕` 2음 버저 · `🫶` 따뜻한 상승 벨 2음 · `👏` 노이즈 박수 3연타 · `👍` 딩동 · `👎` 내려가는 부우~ · `🎉` 아르페지오+팝 · `😲` 상승 놀람음 · `😄` 통통 칩튠 3연타
   - **🥁 두구두구 발표**: 드럼롤 12타 + 마무리 / **🏆 상 건네기(수상 팡파르)**: 3음 상승 도미솔 + 화음 차임 + 박수 + 폭죽
   - 원격 이벤트(다른 사람이 던지거나 감정표현·수여)도 음소거 OFF면 함께 재생. 전역 45ms·종류별 90ms **쓰로틀**로 동시 다발에도 찢어지지 않음. `AudioContext`는 첫 사용자 제스처에서만 생성·`resume()`, 미지원/차단/`resume` 거부 환경에서도 콘솔 에러·경고 0건으로 조용히 무음 폴백. 수상 팡파르는 본인·타인·모든 접속자 화면에서 정확히 1번.
2. **🏆 수상 결과 스크린 고정 + 🔄 기본 스크린**
   - 상 건네기(`메타.result`)·두구두구 발표(`meta.announce`)는 플래시·컨페티가 끝난 뒤에도 **다음 수여/발표 또는 기본 스크린**까지 대형 스크린에 유지되고, `keys.meta`로 늦게 들어온 접속자에게도 동일하게 보입니다.
   - `🔄 기본 스크린`(방장·지정 MC 전용 · 게스트는 버튼 숨김+호출 차단): `상 건네기` 모달·`무대 보기` 하단 버튼·`🎛️ 스크린 조작`에서 실행 → `2026 연말시상식` 기본 화면으로 즉시 복귀(전원 동기화).
3. **시상 부문 탭 개편 + 두구두구 발표**
   - `⚙️ 관리 → 시상 부문`: 부문명 · **후보**(쉼표/줄바꿈 구분, 최대 12명×40자, 선택) · 한 줄 코멘트. `▲▼` 로 순서 변경(목록 순서 = 발표 순서, `keys.meta` 동기화).
   - 맵의 대형 스크린을 누르거나(방장·MC) `🎛️ 스크린 조작 → 부문 버튼`을 누르면 목록 맨 위부터 하나씩 **두구두구 발표**(`meta.announce`, 커서 `meta.cursor`): 팡파르·컨페티 없이 `🥁 두구두구두구…` 드럼롤 + `★ NOW ANNOUNCING ★` 패널 + 부문명 + 후보가 있을 때만 후보 목록 표시, 수상자는 표시하지 않음. 상 건네기 시 상 이름 아래 수상자(+코멘트) 고정.
4. **🎛️ 스크린 조작 간편 패널 (방장·지정 MC 전용)**
   - `📺 무대 보기` 상단 `🎛️ 스크린 조작` 버튼(또는 `🏆 상 건네기` 모달의 `🎛️ 스크린 조작`): 등록된 **부문 버튼 한 번으로 두구두구 즉시 발표**, `🔄 첫 메인화면` 으로 기본 화면 복귀, `🏆 상 건네기` 도 같은 곳에서 이어짐. 게스트에게는 숨김 + 함수 가드.
5. **📺 무대 보기 개선 · 무대 보기 플로팅 감정표현 배지**
   - 무대 보기 캔버스 위에 **누가 무엇을 눌렀는지**(이모지 + 한마디 + 닉네임)가 톡 떠올랐다 사라지는 배지 스트림(본인·타인 모두, 약 2.6초).
   - **YouTube 하단 잘림 수정**: `.sv-scroll` flex 자식 축소(`flex-shrink:0`) 금지 → 16:9 프레임을 자르지 않고 스크롤로 전체 표시.
   - **`🎬 영상 창 띄우기`**: 16:9 전용 팝업 모달(배경 어둡게, ✕ 닫기, `mute=0`) / **`↗ 유튜브에서 열기`**: `https://www.youtube.com/watch?v=…` 새 탭(`target=_blank rel=noopener`).
   - **유튜브 미니 BGM 바**: 무대 보기를 닫고 메인 맵을 걸어 다닐 때도 YouTube 음악/영상이 계속 재생됩니다. 상단 HUD 바로 아래 초슬림 1줄 바(16:9 미니 pip + `🎵` 라벨 + 접기 `▾/▸` + 닫기 `✕`), 접기는 `display:none` 없이 2px pip로만 줄여 재생 유지, 각자 기기 첫 `▶ 한 번 눌러 재생` 안내 포함. YouTube 화면이 설정됐을 때만 노출되며 무대 보기·영상 창이 열리면 미니 pip는 잠시 멈춰 **한 번에 플레이어 1개**만 재생합니다.
6. **연단 가림(Y-sort) · 드링크 0% 컵 제거 · 수상 소감 버튼 제거**
   - 연단·트로피 충돌박스 축소 + `PODIUM_FOOT_Y=384` Y-sort → 연단 **뒤쪽 통로로 지나갈 때 캐릭터가 트로피·연단에 가려지고**, 앞에서는 캐릭터가 앞에 그려집니다(받침대 고체는 그대로).
   - 드링크를 다 마셔 **0%가 되는 순간** 손에 든 컵·드링크 도크가 즉시 사라지고(presence `drink: null`) 상대 화면에서도 함께 사라집니다.
   - 연단의 `🎤 수상 소감 말하기` 버튼·팝업 제거 → 하단 채팅으로 통일(무대에서 보낸 채팅도 말풍선으로 떠서 "수상 소감" 역할).
7. **'게스트/손님' 닉네임 깜빡임 근본 수정**
   - 원인: (a) 탭이 숨겨질 때(`visibilitychange`) `removePresence()`로 내 presence를 지웠는데 숨은 탭의 자가 복구가 곧바로 다시 쓰는 **삭제↔재기록 반복**, (b) 닉네임이 비어 있는 순간(초대 링크 자동 입장 직후 등) `profile.nickname || t('ticket.guest')`(=`GUEST`)가 presence·채팅·수여자 이름에 그대로 쓰임, (c) 상대가 잠깐 사라지면 `nickOfUid`가 `GUEST`를 반환하고, 받는 쪽은 `old.nick = p.nick`으로 빈값/기본값을 그대로 덮어씀.
   - 수정: **쓰기 쪽** — online.js가 내 마지막 유효 닉네임(`state.myNick`)을 기억해 빈값·`GUEST`가 와도 절대 덮지 않고, 탭을 내려도 presence를 지우지 않으며(`pagehide`에서만 삭제) 숨은 동안 자가 복구 재전송을 멈춤, 다시 보이면(`visibilitychange`/`focus`/`pageshow`) 즉시 재전송. **읽는 쪽** — online.js `state.nickCache` + app.js `nickCache`로 uid별 마지막 유효 닉네임을 캐시(presence·채팅·fx에서 학습)해 빈값·`손님`·`게스트`·`GUEST`는 무시하고, `nickOfUid`·수여 대상 닉네임·채팅·명찰 모두 캐시를 우선 사용.
8. **기타**
   - 방장이 자기 슬라이드를 넘긴 뒤 MC가 같은 번호로 되돌려도 방장이 채택하도록 `lastAdoptedSlide` 동기화 보정.
   - `firestore.rules` **무변경**(새 키 `meta.result` · `meta.announce` · `meta.cursor` · `awards[].candidates` 는 모두 기존 `keys.meta` 안에 들어감).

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
- **기본(로열 골드 · 레드·골드) 테마 단일 고정** (v2.3 — 다른 테마·`🎨` 버튼·테마 선택 UI 없음)
- 우상단 **`🎵 BGM` 버튼**(v2.3 — ON/OFF 토글 + 재생 중 초록 점 · 맵 HUD `🎵` 과 상태 공유) · `🌐` 언어: 한국어(기본) / English / 日本語 / 中文 — **UI 라벨만 번역**하고 행사 제목·수상 부문·방명록·닉네임 등 사용자 입력 문구는 원문 그대로 보존
- 하단 출처 표기: `ぴぽや (Pipoya)` · `Galmuri` · `BGM: Soon's BGM (길순의 방송BGM) — 시상식 BGM (방송용/저작권 없는 BGM)` (https://youtu.be/Zg9N0aG4MNc) 링크 포함

### 2-2. 메인 맵 — 시상식 무대 & 관객석 (Canvas, 월드 960×1280)
- **상단 중앙 시상식 무대**: 벨벳 커튼 · 발랑스 전구 · **대형 스크린**(v2.2 기본/메인 화면 = `★ AWARDS NIGHT ★` · 행사 제목 · 부제 · 날짜 · 현재 무대 스크린 문구 / 두구두구 발표 · 수상 고정 / 무대 스크린 미디어 / 수상 플래시) · 스포트라이트 원추 빔 3개 · 연단(Podium) · 황금 트로피
  - 무대 계단으로 올라가 **연단 근처에서 `🎤 수상 소감 말하기`** → 직접 입력 팝업 → 실제 입력 문장이 말풍선 + 무대 자막 + 채팅 + 폭죽
  - **대형 스크린을 클릭/탭 → 다음 시상 부문 발표** + 컨페티 + 연단 말풍선 (온라인이면 모두의 화면에 컨페티·스크린 플래시)
- **중앙 레드카펫 통로**: 입구에서 무대 계단까지, 골드 스탠션 로프·다이아 패턴
- **좌우 관객석**: 벨벳 의자 **16석**(왼쪽 A1~A8 · 오른쪽 B1~B8, 4줄×2열씩) — 앉기 가능, 착석 시 항상 **무대 방향(`up`)** 고정, 착석하면 **`📺 무대 보기`** 버튼 노출. 의자 번호가 VIP 초대권 좌석 번호에 반영됨
- **하단 좌측 웰컴 드링크 바**: 논알코올 스파클링 · 아메리카노 · 자몽 에이드 · 핫초코 4종. 주문하면 캐릭터가 컵을 들고, `한 모금`마다 **100 → 75 → 50 → 25 → 0%**. 다시 주문하면 새로 100% 시작. 화면 우하단 드링크 도크에 남은 양 표시
- **하단 우측 웰컴 기프트(구디백) 데스크**: `웰컴 기프트 열기` → 수령 → 감사 카드 + **VIP 기념 배지** + 주최자 업로드 이미지 슬롯(기본 공란). 주최자 토글(기본 OFF)로 **원본 이미지 저장 허용/차단**
- **무대 우측 옆 포토월(Step & Repeat)**: 배경 3종 · 프레임 3종 + 아바타 + 이름 → **PNG 저장**
- **무대 좌측 옆 축하 방명록 보드**: 최근 메시지 미리보기 + 모달에서 작성/조회. **무깜빡임**
- **아바타**: Pipoya NEKONIN 고양이·곰 **32종 스프라이트 그리드** + 닉네임(최대 12자) + 🎲 랜덤 + 미니 무대 미리보기
- **부드러운 걷기**: 이동 중에만 `±0.04rad` 사인파 흔들림, 정지 시 0으로 감쇠. 이동 속도 **240px/s**
- **시야 밖 이름표·말풍선 컬링** (화면 밖 개체의 이름표/말풍선은 그리지 않음 / 캐릭터 본체는 항상 그림)
- **말풍선/채팅**: 하단 입력창에서 말하기 → 캐릭터 위 말풍선(6초) + `💬 채팅` 패널 기록
- **조작**: 모바일·PC **탭/클릭 이동** + **WASD / 방향키** + 모바일 **가상 조이스틱**. 가까이 가면 화면 하단에 맥락 버튼(💺 좌석 앉기 / 🎤 수상 소감 / 📺 무대 보기 / 🍹 드링크 주문 / 🎁 기프트 / 📸 포토월 / ✍️ 방명록 / 🧍 일어서기)이 나타남. 물건을 직접 탭하면 가까이 걸어가서 자동으로 이용

### 2-3. 방문객 티켓 — `🎟️ VIP 초대권`
- 닉네임 · 아바타 · 행사명 · 날짜 · **좌석 번호**(앉은 좌석, 앉지 않았으면 `자유석`)가 찍힌 도트 티켓 모달 + **PNG 저장** (`awards-ticket-<닉네임>.png`)

### 2-4. 주최자 관리 모달 (`⚙️`) — 5탭
1. **행사 정보**: 제목 · 부제 · 날짜 · 현재 무대 스크린 문구
2. **시상 부문**: 부문명 · 수상자 · 한 줄 코멘트 **추가 / 수정 / 삭제(2단계 확인)** + **발표** 버튼
3. **무대 스크린** (v2.0): `제목·부문` / `YouTube` / `Google Slides` / `이미지 슬라이드` / `Discord` — 위 1번 항목 참고
4. **웰컴 기프트**: 제목 · 감사 문구 · 이미지 업로드(자동 압축) · **원본 이미지 저장 허용 토글(기본 OFF)** · 저장
5. **데이터**: **JSON 백업 다운로드** · **JSON 복원** · **전체 초기화**(2단계 확인 → 새로 시작)

### 2-5. 저장 방지 (`awards-protect`)
- 일반 우클릭 · 드래그 · 길게 눌러 저장 · 텍스트 드래그 선택 방지(CSS + JS `contextmenu`·`dragstart`·`selectstart` 차단). 입력창은 예외
- **공식 저장 버튼은 정상 동작**: 티켓 PNG · 포토월 PNG · (허용 시) 웰컴 기프트 원본 이미지 · JSON 백업

### 2-6. 테마 · 언어
- **테마는 기본(로열 골드 · 레드·골드) 단일 고정** (v2.3): CSS 변수(`html[data-theme='royal']` / `:root`)와 Canvas 팔레트(`PALETTES.royal`) 하나만 사용. 예전 `awards_v1_theme` 저장값·백업·외부 값은 무시
- 번역은 `i18n.js` 의 UI 라벨 × 4개 언어. 사용자 데이터는 번역하지 않음

---

## 3. 실시간 온라인 (`👥` · `online.js` + `firebase-config.js`)

**v2.6부터 온라인 시상식 전용 무료 Firebase Spark 프로젝트 `online-awards-c49bb`** 를 씁니다(생카 `saengka-online` 프로젝트와 분리 — 무료 일일 한도 분리). Firestore 컬렉션은 `awards/` 만 사용합니다.

| 구분 | 온라인 생카 | 온라인 시상식 |
|---|---|---|
| Firebase 프로젝트 | `saengka-online` | **`online-awards-c49bb`** (v2.6 전용 분리) |
| 방 문서 | `saengka/{cafeCode}` | **`awards/{roomCode}`** (`kind: 'awards'`, `XXXX-XXXX`) |
| 큰 이미지 | `saengka/{cafeCode}/assets/{assetKey}` | **`awards/{roomCode}/assets/{assetKey}`** (웰컴 기프트 `gift_image` · 이미지 슬라이드 `slide_0..` — 950KB 안전선) |

- `firebase-config.js` 의 값은 **전용 프로젝트 `online-awards-c49bb`** (`projectId: "online-awards-c49bb"` · apiKey·authDomain·storageBucket·messagingSenderId·appId) 공개 값입니다. (생카 `exports/saengka-online/firebase-config.js` 는 수정하지 않음)
- **초대 링크**: `?awards=XXXX-XXXX` 또는 `?room=XXXX-XXXX` 로 자동 입장. `👥` 버튼(온라인 모달)에서 방 만들기 · 방 코드로 입장 · 방 코드/초대 링크 복사 · 방 나가기 · 접속자 목록(방장의 `🎤 MC 지정/해제`) 확인
- **게스트(방장이 아닌 접속자)에게는 `⚙️` 주최자 관리 버튼이 숨겨집니다.** MC도 ⚙️는 숨겨집니다(권한은 `🏆 상 건네기` + 슬라이드 넘기기만). 로컬 모드(방 미접속)에서는 내 기기 저장소로 관리 가능
- 한 방 최대 **10명**
- **실시간 동기화 대상 (방 문서 `keys`)**
  - `presence`: 닉네임 · 아바타 · 좌표 · 방향 · 좌석 · 드링크 · 말풍선 — 타인 이동은 **280px/s 보간**, 2초 스로틀 + 정지 후 최종 좌표 1회, 동일 값 스킵, 12초 heartbeat, **25초 이상 갱신 없는 유령 정리(방장, 20초 간격)**. 신선도는 **로컬 목격 시각(presenceSeen)** 기준(기기 시계 오차 무관), 내 presence가 사라지면 자동 재전송
  - `meta`: 행사 정보 · 시상 부문 · 현재 발표 부문 · 웰컴 기프트(`allowGiftDownload`) · **무대 스크린(`screen`: kind/youtubeId/gsheetUrl/discordUrl/slides/slideIndex)** · **MC 명단(`mcUids`)** — 방장만(700ms 디바운스). `meta.screen.slideIndex` 는 방장·MC가 **부분 업데이트**로 동기화
  - `guestbook`: 축하 방명록 (400ms 디바운스, id 합집합 병합, 무깜빡임)
  - `chat` (v2.0 · **v2.6 수정**): 채팅 · 수상 소감 · 축하 공지 로그 — 최근 **50개**, 350ms 디바운스, **원격 배열 순서가 단일 기준**(v2.6 — `_at` 정렬 제거), 50개 밖으로 밀려난 메시지는 `evictedChatIds`(300 FIFO)로 차단, 원격에 없는 **내 메시지만** 최근 15초·창이 찬 상태에서 최대 2회 재전송(남의 메시지 재전송 0), 무깜빡임
  - `fx.<uid>` (v2.0 · **v2.7 공동수상**): **접속자별 자기 슬롯**에만 쓰는 이펙트 이벤트 — `award`(부문 발표) · `reaction`(감정표현) · `throw`(꽃/토마토) · `give`(MC 상 건네기, v2.7 `targetUids`·`targetNicks`·`joint` 배열 + 하위 호환 `targetUid`·`targetNick`). 새 이벤트 id가 들어오면 로컬 수신 즉시 실행(첫 스냅샷은 재생 안 함 → 시계 오차·동시 클릭 충돌 없음)
- **안전장치**: 모든 요청 **15초 타임아웃** · 같은 값 쓰기 스킵 · **무료 일일 한도 초과(`resource-exhausted`) 시 친절 안내 + 로컬 모드 자동 폴백** · 권한 오류/오프라인/익명 로그인 실패/방 없음/정원 초과/잘못된 코드 등 한국어 안내 · 연결이 끊겨도 앱은 로컬 모드로 100% 계속 동작
- 브라우저가 숨겨지거나 페이지를 떠나면 내 presence를 정리하고, 다시 보이면 즉시 재전송

### ⚠️ Firestore 규칙 게시 (v2.6 — 전용 프로젝트 `online-awards-c49bb` 용 `awards/` 단독 규칙)

`exports/online-awards/firestore.rules` 는 **v2.6부터 전용 프로젝트 `online-awards-c49bb` 용 `awards/{roomCode}` 단독 규칙 파일**입니다(생카 `saengka/` 블록 없음).

- `match /awards/{roomCode}` + `match /awards/{roomCode}/assets/{assetKey}` 블록의 **보안 조건은 기존 통합본(v1.0)의 awards 블록과 100% 동일**합니다(get: 방 코드 아는 로그인 사용자 · list 불가 · create/update: `kind=='awards'`·`keys is map`·`updatedBy==auth.uid` · delete 불가 · assets: `k==assetKey`·`v is string`·`by==auth.uid` · 그 밖의 모든 경로 차단).
- **콘솔 게시 방법**
  1. <https://console.firebase.google.com> → 프로젝트 **`online-awards-c49bb`** 선택
  2. 왼쪽 **Firestore Database → 규칙(Rules)** 탭
  3. 이 저장소의 `firestore.rules` **전체 내용**을 그대로 붙여넣고 **[게시(Publish)]**
  4. Authentication → Sign-in method → **익명(Anonymous)** 사용 설정
- `exports/saengka-online/firestore.rules`(생카 통합본)는 건드리지 않았습니다. 생카는 기존 `saengka-online` 프로젝트에서 종전대로 동작합니다.

---

## 4. 저장 · 데이터

| 키 (localStorage) | 내용 |
|---|---|
| `awards_v1_meta` | 행사 정보 · 시상 부문 · 현재 부문 · 웰컴 기프트 · **무대 스크린(`screen`) · MC 명단(`mcUids`)** |
| `awards_v1_profile` | 아바타 id · 닉네임 · 좌석 번호(`ticketSeat`) |
| `awards_v1_guestbook` | 축하 방명록(최대 150개) |
| `awards_v1_theme` / `awards_v1_lang` / `awards_v1_joy` | (테마 — v2.3부터 무시·항상 기본 테마 고정) · 언어 · 조이스틱 토글 |
| `awards_v1_bgm` / `awards_v1_sfx` | 내장 BGM ON/OFF(기본 ON · 끄면 새로고침에도 자동 재생 안 함 · 기기별 독립) · 🔊 효과음 ON/OFF(기본 ON) |
| `awards_v1_gift_claimed` | 웰컴 기프트 수령 여부 |

- IndexedDB `awards-v1` → 저장소 `kv` → `gift_image` · `slides`(이미지 슬라이드 백업, localStorage 용량 초과 대비). 실패해도 무시하고 계속 동작
- 모든 localStorage/IndexedDB 접근은 try/catch 로 감싸 **저장소가 막힌 브라우저에서도 앱이 정상 동작**합니다.
- 채팅 로그(`chatLog`)는 메모리(세션) 기준 — 방에 접속하면 `keys.chat` 으로 접속자끼리 공유됩니다.
- 관리 → 데이터 탭의 **JSON 백업/복원**은 행사 정보(무대 스크린·MC 명단 포함)·프로필·방명록을 한 파일(`online-awards-backup-YYYYMMDD-HHmm.json`)로 저장/복원합니다.

---

## 5. 파일 구조

```
exports/online-awards/
├── index.html            로비 · 맵 HUD · 하단 도크(감정표현·던지기·채팅) · 조이스틱 · 채팅 패널 · 무대 보기 오버레이 · 모달 루트
├── styles.css            기본(로열 골드) 테마 CSS 변수 단일 · 레이아웃 · 로비 🎵 BGM 버튼 · 신규 UI(조이스틱/채팅/무대 보기/무대 스크린 관리) · 반응형(390~1280)
├── i18n.js               UI 라벨 번역 ko/en/ja/zh
├── app.js                로비/맵 Canvas 렌더 · 이동·충돌·좌석 · 드링크/기프트/포토월/방명록/티켓/관리 · 감정표현·던지기·수상 소감·채팅·MC·상 건네기·무대 보기 · 온라인 훅
├── online.js             실시간 온라인 (awards/{roomCode} · Firestore · presence/meta/guestbook/chat/fx/slide)
├── firebase-config.js    v2.6 전용 무료 Firebase 프로젝트 online-awards-c49bb 공개 설정 (window.AWARDS_FIREBASE_CONFIG)
├── firestore.rules       v2.6 전용 보안 규칙 (online-awards-c49bb · awards/{roomCode} 단독 · awards 보안 조건은 기존과 100% 동일)
├── sw.js                 서비스 워커 (network-first 코드 자원, cache-first 이미지/폰트/drumroll.mp3/award.mp3, cache awards-v10 · bgm.m4a 미가로채기)
├── manifest.json         PWA 매니페스트
├── icon-192.png / icon-512.png / apple-touch-icon.png
└── assets/
    ├── bgm.m4a           v2.2 내장 BGM — Soon's BGM (길순의 방송BGM) · 시상식 BGM (방송용/저작권 없는 BGM), AAC 44.1kHz stereo 219.939s 3.56MB (커버 mjpeg 제거)
    ├── drumroll.mp3      v2.2 🥁 두구두구 발표 SFX (사용자 제공 MP3 · 5.948s · 48kHz stereo · 144,220 B)
    ├── award.mp3         v2.4 🏆 상 수령(상 건네기) 효과음 (사용자 제공 MP3 · 4.164s · 48kHz stereo · 115,420 B · 재인코딩 없이 원본 그대로)
    ├── nekonin/pipo-nekonin001~032.png   Pipoya NEKONIN 32종 (96×128, 4방향×3프레임)
    └── fonts/Galmuri11.woff2 · Galmuri11-Bold.woff2 · Galmuri9.woff2 · Galmuri7.woff2
```

---

## 6. 에셋과 출처

- **Character sprites**: [ぴぽや (Pipoya)](https://pipoya.itch.io/pipoya-free-rpg-character-sprites-nekonin) — *PIPOYA FREE RPG Character Sprites NEKONIN* (고양이·곰 32종, 96×128). `exports/saengka-online/assets/nekonin/` 에서 **원본 그대로 복사**해 사용하며 재배포하지 않습니다.
- **Font**: [Galmuri](https://quiple.dev/galmuri) (OFL, © quiple) — 4종을 로컬 번들로 포함
- **BGM**: **Soon's BGM (길순의 방송BGM)** — *시상식 BGM (방송용/저작권 없는 BGM)*, https://youtu.be/Zg9N0aG4MNc — 사용자가 직접 전달한 파일(`assets/bgm.m4a`, 원본 그대로 · 커버 이미지만 제거)을 내장 배경음악으로 사용합니다.
- **두구두구 SFX**: 사용자 제공 드럼롤 MP3(`assets/drumroll.mp3`, 5.948s) — `두구두구` 발표에서 합성음 대신 재생.
- **상 수령 효과음**: 사용자 제공 수상 효과음 MP3(`assets/award.mp3`, 4.164s · 48kHz stereo · 115,420 B · 원본 `AudioCutter_myinstants2-5865fbb75d0c4f1c818f4b13cbdb336d.mp3` 그대로) — 상 건네기(수여/수상) 순간 합성 팡파르 대신 재생.
- **그 외 모든 그래픽**: 로비·무대·스크린·트로피·의자·소품, **꽃다발·토마토·터짐 파티클·🏆 배지·MC 배지·조이스틱·채팅 패널·무대 보기 UI** = **HTML5 Canvas / CSS 코드로 직접 그림**. 이모지는 시스템 이모지 폰트. **AI 생성 이미지 0장**. 외부 배경 이미지 없음
- YouTube·Google Slides iframe은 주최자가 입력한 공개 링크만 임베드(무료, API 키 없음)

---

## 7. 검증 결과 (v2.0 · 로컬)

로컬 서버 + Playwright(Chromium headless)로 검증했고, **모든 수치는 실제 실행 결과**입니다.

| 스위트 | 내용 | 결과 |
|---|---|---|
| 코어 ×3뷰포트 (`test_core_v20.py`) | **390×844 · 768×1024 · 1280×800** — 로비/테마/언어 · 조이스틱 표시/토글/아날로그 대각 이동(상태 vecX/vecY)·탭·WASD 병행 · 감정표현 8종 문구·통통 바운스(픽셀 변화→정지) · 꽃/토마토 던지기·600ms 쿨타임·포물선→터짐→소멸 · 빠른 바 접기(도크 높이 변화) · 좌석 착석→`📺 무대 보기` 버튼(조이스틱과 겹침 0)→오버레이(Canvas 픽셀·수상 정보)→감정표현/던지기→닫기 · 수상 소감 직접 입력(빈 값 기본 멘트·Enter) · 채팅(패널·배지·무깜빡임 0 mutation·50개 상한) · 관리 5탭(무대 스크린: YouTube 파싱/`youtube-nocookie`+`mute=0`+▶ 힌트, Google Slides 공유→embed 변환/iframe, 이미지 슬라이드 2장≤950KB/◀▶·wrap·맵 스크린 픽셀 변화, Discord 원탭 버튼 `target=_blank rel=noopener`, 잘못된 URL 거절) · `🏆 상 건네기`(부문 선택/직접 입력/금색 컨페티/스크린 플래시/트로피/채팅 공지) · 드링크·기프트·방명록·티켓·포토월·관리 탭 회귀 · 저장 방지 · 가로 넘침 0 · 콘솔 오류 0 | **274 PASS / 0 FAIL** |
| 실시간 온라인 2인 (`test_online_v20.py`) | **PC 1280×800 호스트 ↔ 모바일 390×844 게스트(Firebase 모킹)** · 모바일 기기 시계 **−120초** 편차 재현 · 초대 링크 자동 입장 · 양방향 presence(시계 오차에도 서로 보임, 2.5초 유지) · **+180초 시계 새 기기**도 정상 · **Canvas 픽셀 crop 전후 비교로 모바일↔PC 양쪽에서 상대가 실제 그려짐 확인** · 퇴장/재입장(owner 유지) · 채팅 `keys.chat` 양방향·안읽음 배지·무깜빡임·50개 상한 · 감정표현 양방향(통통·로컬 수신 시각 6초 만료) · 던지기 양방향 · 직접 입력 수상 소감(PC: 큰 말풍선·연단 자막·컨페티·🏆 배지) · 부문 발표 fx(시계 −120초 모바일에서도 컨페티·스크린 플래시·자막) · 무대 스크린 YouTube→Google Slides→이미지 슬라이드(`assets/slide_0·slide_1` 분리 저장)→Discord 실시간 동기화 · 슬라이드 번호(방장→모바일, **MC→방장 채택**) · **MC 지정/해제**·`🎤 MC` 태그·MC `pushMeta` 차단·⚙️ 숨김 · **MC `🏆 상 건네기`**(대상자 uid-A 선택·부문·메시지 → PC 스크린 플래시·금색 컨페티·대상자 🏆·채팅 🏆 축하 공지·토스트, 직접 입력 부문·무대 전체) · MC 해제 후 권한 회수(버튼 숨김·`doGiveAward` false·`changeSlide` false·guest note) · `resource-exhausted` 폴백 + 로컬 모드 계속 동작 · 콘솔 오류 0 | **85 PASS / 0 FAIL** |
| 견고성 (`test_robust_v20.py`) | localStorage 차단 환경(감정표현·채팅·관리 저장) · indexedDB 없음(기프트·무대 스크린 저장) · 모든 모달(티켓/음료/기프트/포토월/방명록/관리 5탭+무대 스크린 5종/온라인/수상 소감/상 건네기)·채팅 패널·하단 도크·조이스틱·무대 보기 390 뷰포트 내부 + 가로 넘침 0 · SW 등록·컨트롤러·캐시 `online-awards-awards-v3` `?v=2.0`(구 `?v=1.1` 없음) · 오프라인 새로고침 부팅·맵·감정표현 | **38 PASS / 0 FAIL** |

**합계 397 PASS / 0 FAIL.** (v2.0 로컬 · 모든 뷰포트에서 콘솔 error/warning/pageerror/4xx/5xx 0건 — 임베드 검증 시 외부 요청은 테스트에서 스텁 처리)

---

## 8. 검증 결과 (v2.1 · 로컬 + 라이브)

Playwright(Chromium headless) 실측 — **모든 뷰포트에서 콘솔 error/warning/pageerror/4xx/5xx 0건**(외부 임베드 요청은 테스트에서 스텁 처리).

| 스위트 | 내용 | 결과 |
|---|---|---|
| 코어 회귀 ×3뷰포트 (`test_core_v21.py`) | 390·768·1280 — v2.0 전체 기능 회귀(로비·테마·언어·조이스틱·감정표현·던지기·채팅·관리 5탭·무대 스크린 5종·드링크·기프트·방명록·티켓·포토월·상 건네기) | **271 PASS / 0 FAIL** |
| v2.1 신규 기능 ×2뷰포트 (`test_v21_features.py`) | 390·1280 — 🔊/🔇 토글·로컬저장·새로고침 유지·음소거 중 무음 · AudioContext 스파이로 감정표현 8종·꽃·토마토·두구두구·수상 팡파르 호출/노드 생성 검증 · 원격 쓰로틀(12연타→1~3회) · 무음 폴백 3종(AudioContext 없음/생성자 throw/resume 거부) + 실제 AudioContext 12종 호출 · 🏆 결과 고정(9.6초 뒤에도 유지·다음 수여 교체·픽셀 변화) · 🔄 기본 스크린 · 두구두구(스크린 클릭 순서·후보 유무 화면 차이·팡파르/컨페티 0) · 부문 탭 개편(후보 쉼표/줄바꿈 파싱·중복 제거·▲▼ 순서) · 🎛️ 스크린 조작 패널(부문 즉시 발표·첫 메인화면·상 건네기 연결) · 무대 보기 배지(표시→2.6초 소멸) · 연단 뒤 가림(캐릭터 픽셀 비율 0.03 vs 앞 0.65)·뒤 통로 통과·받침대 차단 · 드링크 0% 컵 제거(픽셀=무드링크 기준선) · 수상 소감 제거·무대 채팅 · YouTube 잘림 0·🎬 영상 창 16:9·↗ 유튜브 `_blank noopener` · 미니 BGM 바(HUD/조이스틱/도크 겹침 0·접기 2px pip 재생 유지·닫기·다시 저장 시 복귀·무대 보기/영상 창에서 pip 정지→복귀) | **176 PASS / 0 FAIL** |
| 온라인 2인 회귀 (`test_online_v21.py`) | PC 호스트 ↔ 모바일 게스트(시계 −120초·Firebase 모킹) — v2.0 온라인 전체 회귀 + 방장 슬라이드 채택 보정. 두구두구 발표는 드럼롤(팡파르/컨페티 0)로 기대값 갱신 | **90 PASS / 0 FAIL** |
| 온라인 2~3인 신규 (`test_online_v21_features.py`) | 원격 수신 SFX(감정표현·던지기·두구두구) · 수상 팡파르 **정확히 1번**(본인·타인, 1.3초 뒤에도 1회) · 결과 고정 9.2초 유지·다음 수여 교체·늦게 온 3번째 접속자 동기화 · 게스트 숨김+호출 차단(resetScreen/openScreenCtlModal/announceAward false) · MC 지정 후 🎛️ 패널·부문 발표가 방장·3번째 접속자에게 동기화(방장이 keys.meta 푸시)·MC 상 건네기/🔄 기본 스크린 전원 동기화 · **닉네임 가드**: 탭 숨김 시 presence 유지·빈값/`GUEST`/`게스트`/`손님` heartbeat 패킷에도 실제 닉네임 유지·presence 삭제 중 수여해도 캐시 닉네임 사용·복귀 시 재전송 · 드링크 100→25→0%(`drink:null`) 상대 동기화 · 원격 감정표현이 상대 무대 보기에 배지로 표시 | **47 PASS / 0 FAIL** |
| 견고성 (`test_robust_v21.py`) | localStorage 차단·indexedDB 없음·모든 모달/패널 390 뷰포트 내부·SW 캐시 `awards-v4`·오프라인 새로고침 | **38 PASS / 0 FAIL** |
| **라이브 (GitHub Pages)** (`live_verify_v21.py`) | 390·1280 — HTTP 200·`version 2.1`·`?v=2.1` 5태그·SW `awards-v4`만 존재·캐시 `?v=2.1` 에셋·HUD 겹침 0·🔊/🔇·새로고침 후 음소거 유지·실제 AudioContext 실행/호출·두구두구·수상 팡파르 1회·결과 고정/기본 스크린·🎛️ 패널·미니 BGM 바·무대 보기 잘림 0·🎬/↗·무대 보기 배지·콘솔 0 | **82 PASS / 0 FAIL** |

**v2.1 합계: 로컬 622 PASS / 0 FAIL + 라이브 82 PASS / 0 FAIL.**

---

## 9. 검증 결과 (v2.2 · 로컬 + 라이브)

Playwright(Chromium headless) 실측 — **모든 뷰포트(390×844 · 768×1024 · 1280×800)에서 페이지 콘솔 error/warning/pageerror/4xx/5xx 0건**(외부 임베드 요청은 테스트에서 스텁 처리).

| 스위트 | 내용 | 결과 |
|---|---|---|
| v2.2 신규 (`test_v22_features.py`) | **390·768·1280** — 내장 BGM(`assets/bgm.m4a` HTTP 200 · 3,558,037 B · `audio.loop===true` · volume 0.28 · `preload=none` · 제스처 전 재생/요청 0 · SW pre-cache 미포함): 첫 클릭 자동 시작 · 🎵 BGM 토글/`awards_v1_bgm` 저장/새로고침 유지 · 🔊 SFX 독립 · 끝 지점 루프(되감김·ended 0) · 🥁 두구두구 실제 드럼롤 MP3(5.948s · 0.65 · currentTime=0 리셋 · 2번째 발표 재시작 · SFX OFF 시 정지/미재생) · YouTube 연동(미니 바/무대 보기/🎬 영상 창 열림 → pause, 닫힘 → 복귀, 제목 화면 무대 보기는 유지) · 출처 표기(로비 크레딧 링크 · 관리 데이터 탭 · 4개 언어 i18n + 언어 전환) · HUD 9요소 겹침 0 · 기본 스크린=행사 정보 메인(390·1280: `screenMode` main/award · 캔버스 픽셀 비교로 메인=행사 정보만·상/후보/수상자 미표시·부문 편집해도 메인 불변·무대 보기 카드·🎛️ 첫 메인화면·다음 두구두구 0번부터·새로고침 유지) · 유튜브 미니 플레이어(390·768·1280: iframe 186×105 16:9 · overflow/radius 없음 · `elementFromPoint` 중앙·25%·75% = iframe · 힌트는 영상 아래 · ▲/↗/✕ 1줄 바 · HUD/조이스틱/도크 겹침 0 · 접기 56×32 가시 pip · ↗→🎬 영상 창 · ✕→복귀) · NotAllowedError 조용히 대기→다음 터치 재생 · 드럼롤 NotAllowedError/NotSupportedError → 합성 드럼롤 폴백(호출 1회) · 첫 제스처가 🎵 버튼 · SW awards-v5·drumroll pre-cache·오프라인 | **239 PASS / 0 FAIL** |
| v2.1 코어 회귀 ×3뷰포트 (`test_core_v22.py`) | 390·768·1280 — v2.0·v2.1 전체 기능 회귀(로비·테마·언어·조이스틱·감정표현·던지기·채팅·관리 5탭·무대 스크린 5종·드링크·기프트·방명록·티켓·포토월·상 건네기·저장 방지·가로 넘침 0) · 구 기본 화면 무대 보기 카드 기대값 3건은 v2.2 행사 정보 메인으로 갱신 | **271 PASS / 0 FAIL** |
| v2.1 기능 회귀 ×2뷰포트 (`test_v22_reg_features.py`) | 390·1280 — 🔊/🔇·합성 SFX 12종(AudioContext 스파이)·원격 쓰로틀·무음 폴백·상태 고정·두구두구·후보/순서·🎛️ 패널·무대 보기 배지·연단 뒤 가림·드링크 0%·YouTube 잘림/🎬/↗·무대 보기·미니 플레이어 — 드럼롤 합성→실제 MP3, 접기 pip 56×32 2건은 v2.2 동작으로 갱신 | **176 PASS / 0 FAIL** |
| 견고성 (`test_robust_v22.py`) | localStorage 차단·indexedDB 없음·모든 모달/패널 390 뷰포트 내부·SW 캐시 `awards-v5`·오프라인 새로고침·오프라인 성공(오프라인에선 BGM 스트리밍 요청을 보내지 않고 대기) | **38 PASS / 0 FAIL** |
| 온라인 2인 회귀 (`test_online_v22.py`) | PC 1280×800 호스트 ↔ 모바일 390×844 게스트(기기 시계 −120초 · Firebase 모킹) — v2.0·v2.1 온라인 기능 전체 회귀 | **90 PASS / 0 FAIL** |
| 온라인 2~3인 기능 (`test_online_v22_features.py`) | 원격 수신 SFX·수상 팡파르 1회·결과 고정·늦은 접속자·게스트 권한·MC 지정/상 건네기/🔄 기본 스크린 전원 동기화·닉네임 가드·드링크 100→0% | **47 PASS / 0 FAIL** |
| 온라인 메인 화면 동기화 (`test_online_v22_mainscreen.py`) | 호스트·모바일(시계 −120초)·늦은 3번째 접속자 — 행사 정보('야르')+부문('상'/'후보 ㅇ') `keys.meta` 동기화 · 두구두구/상 건네기 → 전원 `screenMode=award` · 🔄 기본 스크린 → 전원 `main`·result/announce null·cursor −1·Firestore `keys.meta.screenMode=main` · 모바일/PC/늦은 접속자 캔버스 = 행사 정보 메인(상/ㅇ 미표시 픽셀 비교) · 무대 보기 카드 행사 정보만 · 콘솔 0 | **18 PASS / 0 FAIL** |
| **라이브 (GitHub Pages)** (`live_verify_v22.py`) | 390·768·1280 — HTTP 200·`version 2.2`·`?v=2.2` 5태그·라이브 `assets/bgm.m4a` 200(3,558,037 B)·`assets/drumroll.mp3` 200(144,220 B)·SW `awards-v5`만 존재·캐시 `?v=2.2` 에셋+drumroll·bgm.m4a 미캐시·로비 BGM 크레딧 링크·첫 제스처 BGM 자동 재생(219.939s)·🎵 토글/저장/새로고침 유지·SFX 독립·루프 되감김·두구두구 실제 드럼롤 MP3·🔄 기본 스크린→행사 정보 메인(캔버스 픽셀 OK)·미니 플레이어 186×105(≥160×90) iframe·`elementFromPoint` 중앙=iframe·접기 가시 pip·↗ 영상 창·✕ 복귀·YouTube 중 BGM pause→닫힘 복귀·HUD 겹침 0·콘솔 0 (테스트가 루프 확인을 위해 끝 지점으로 시크할 때 생기는 미디어 Range `ERR_ABORTED` 2건은 페이지 콘솔 에러 아님) | **114 PASS / 0 FAIL** |

**v2.2 합계: 로컬 879 PASS / 0 FAIL + 라이브 114 PASS / 0 FAIL.**

스크린샷(`downloads/online-awards-v2-2-shots/`): `v2.2_live_mini_player_real_390.png`(실제 YouTube 16:9 큰 iframe+1줄 컨트롤 바) · `v2.2_live_main_screen_390.png`(🔄 기본 스크린 = 행사 정보 메인) · `v2.2_main_screen_390.png`·`v2.2_main_screen_1280.png`(제목·부제·날짜·`야르`) · `v2.2_main_screen_stage_390.png` · `v2.2_mini_player_390.png`·`v2.2_mini_player_collapsed_390.png` · `v2.2_map_390.png`·`v2.2_map_1280.png`.

---

## 10. 검증 결과 (v2.3 · 로컬 + 라이브)

Playwright(Chromium headless) 실측 — **모든 뷰포트(390×844 · 768×1024 · 1280×800)에서 페이지 콘솔 error/warning/pageerror/4xx/5xx 0건**(외부 임베드 요청은 테스트에서 스텁 처리).

| 스위트 | 내용 | 결과 |
|---|---|---|
| v2.3 신규 (`test_v23.py`) | **390·768·1280** — 기본 테마 단일 고정(로비·HUD·관리 5탭에 `🎨`/테마 UI 0 · `#lobbyThemes`/`.theme-choice`/`#themePop` 없음 · `html[data-theme]=royal` · body bg `#120d24`) · 구버전 저장값 시드(`theme=velvet/midnight/blue/빈값` + `meta.theme:'blue'` + `remoteMeta.theme:'midnight'`)에서도 기본 테마 고정·콘솔 0·맵 팔레트 정상 · `Awards.setTheme('midnight'/'velvet'/'blue')` 무시 · **로비 진입 즉시 `bgmAudio.play()` 시도**(제스처 전 play 스파이 ≥1 · `bootAttempted` · `lastReason=boot`) · 차단(NotAllowedError) 시 `blocked≥1`·`errors=0`·`unavailable=false`·콘솔 0으로 대기 · **로비 🎵 BGM 버튼**(라벨 `🎵 BGM` + 상태 점 · 2버튼만 · 뷰포트 내부 · 🌐/로비 콘텐츠/크레딧 겹침 0 · 가로 넘침 0) · 로비 🎵 첫 터치 1번에 재생(`plays`↑ · `currentTime>0.25` · 219.939s · 초록 점 `bgm-playing`/`data-bgm-playing=1`) · 로비 🎵 OFF/ON 토글·`awards_v1_bgm` 저장·새로고침 OFF 유지(부팅 재생 시도 0)·다시 켜기 · 🔊 SFX 독립 · 맵 HUD 7버튼(`themeBtn` 없음)·겹침 0·로비↔HUD 상태 양방향 동기화 · 관리 데이터 탭 BGM 크레딧 유지 · v2.2 회귀(기본 스크린=행사 정보 메인·두구두구 실제 드럼롤 MP3 5.948s·186×105 미니 플레이어 `elementFromPoint`=iframe·무대 보기/🎬 영상 창/미니 바 YouTube 중 pause → 닫힘 시 복귀·Soon's BGM 크레딧) · **정책 차단(게이트) 후 첫 터치 1번에 재생**: 로비 화면(캔버스) 터치 · `🎟️ 입장` 버튼 터치(아바타 모달 상태에서 이미 재생) · **자동재생 허용 브라우저(`--autoplay-policy=no-user-gesture-required`)**: 제스처 0으로 로비에서 바로 재생(`gestureSeen=false` · `blocked=0`)·로비 🎵 로 OFF/ON·맵에서도 계속 재생 | **158 PASS / 0 FAIL** |
| 코어 회귀 ×3뷰포트 (`test_core_v23.py`) | 390·768·1280 — v2.0·v2.1·v2.2 전체 기능 회귀(언어·조이스틱·감정표현·던지기·채팅·관리 5탭·무대 스크린 5종·드링크·기프트·방명록·티켓·포토월·상 건네기·저장 방지·가로 넘침 0) · 테마 전환 기대값 1건은 v2.3 "`🎨` 없음 · royal 고정" 으로 갱신 | **271 PASS / 0 FAIL** |
| 견고성 (`test_robust_v23.py`) | localStorage 차단·indexedDB 없음·모든 모달/패널 390 뷰포트 내부·SW 캐시 `awards-v6` `?v=2.3`·오프라인 새로고침·오프라인에서 BGM 스트리밍 요청 0(대기) | **38 PASS / 0 FAIL** |
| 온라인 2인 회귀 (`test_online_v23.py`) | PC 1280×800 호스트 ↔ 모바일 390×844 게스트(기기 시계 −120초 · Firebase 모킹) — v2.0~v2.2 온라인 기능 전체 회귀 | **90 PASS / 0 FAIL** |
| **라이브 (GitHub Pages)** (`live_verify_v23.py`) | 390·768·1280 — HTTP 200·`version 2.3`·`?v=2.3` 5태그·로드된 js/css 전부 `?v=2.3`·라이브 `assets/bgm.m4a` 200(3,558,037 B)·`assets/drumroll.mp3` 200(144,220 B)·`sw.js` `awards-v6`·SW 캐시 `online-awards-awards-v6` 만 존재(`?v=2.3` 에셋 · bgm.m4a 미캐시 · `awards-v5` 삭제)·로비 `🎨`/테마 UI 없음·`data-theme=royal`·`🎵 BGM` 버튼(겹침 0)·Soon's BGM 크레딧·**로비 진입 즉시 `play()` 시도**(제스처 전 스파이 ≥1 · `lastReason=boot`)·차단 시 콘솔 0으로 대기→로비 🎵 첫 터치 1번에 재생(219.939s)·OFF/ON 저장·새로고침 OFF 유지·맵 HUD 7버튼(🎨 없음)·겹침 0·상태 동기화·YouTube 미니창 186×105·YouTube 중 pause→닫힘 시 복귀·콘솔 0 (미디어 스트리밍 초기 Range 요청 중단에 따른 `bgm.m4a net::ERR_ABORTED` 1건은 브라우저 정상 동작으로 페이지 콘솔 에러 아님) | **78 PASS / 0 FAIL** |

**v2.3 합계: 로컬 557 PASS / 0 FAIL + 라이브 78 PASS / 0 FAIL.**

스크린샷(`downloads/online-awards-v2-3-shots/`): `v2.3_lobby_bgm_390.png`(라이브 로비 — 우상단 `🎵 BGM` 버튼 재생 중 초록 점 · 테마 선택 UI 없음) · `v2.3_map_hud_no_theme_390.png`(라이브 맵 — HUD `🎨` 제거 후 7버튼) · `v2.3_local_lobby_bgm_390.png` · `v2.3_local_map_hud_390.png`(로컬 동일).

---

## 11. 검증 결과 (v2.4 · 로컬 + 라이브)

Playwright(Chromium headless) 실측 — **모든 뷰포트(390×844 · 768×1024 · 1280×800)에서 페이지 콘솔 error/warning/pageerror/4xx/5xx 0건**(외부 임베드 요청은 테스트에서 스텁 처리).

| 스위트 | 내용 | 결과 |
|---|---|---|
| v2.4 신규 (`test_v24_features.py`) | **A. 수상 효과음 award.mp3 ×390·768·1280**(15×3) — version 2.4 · `?v=2.4` 5태그 · `sw.js` `awards-v7`·`?v=2.4`·award.mp3+drumroll.mp3 pre-cache·bgm.m4a 미포함 · `<audio id="awardAudio" src="./assets/award.mp3" preload="none" playsinline>` · `assets/award.mp3` HTTP 200 · **115,420 B** · volume 0.70 · 상 건네기 → `calls.give+1`·`award.plays=1`·not paused·4.164s·합성 voice 0 · `awardAudio.play()` 호출·HTTP 200 · **드럼롤 재생 중 수상 → 드럼롤 paused + currentTime=0 후 award.mp3 재생** · **연속 수상 → currentTime=0 재시작** · 🔇 음소거 → 즉시 정지·호출/재생 0 → 해제 후 재생 · **A-2 NotAllowedError**(4) → `blocked=1·fallbacks=1·plays=0·calls.give=1`·합성 팡파르 voice 활성·콘솔 0 → 해제 후 실제 MP3 재생 · **A-3 NotSupportedError**(3) → `unavailable·errors=1`·합성 폴백 → 다음 수상은 바로 합성 · **B. 부사회자 스크린 깜빡임 2인 모킹**(20)** — PC 1280×800 호스트 ↔ 모바일 390×844 지원 MC(초대 링크 입장·기기 시계 −120초) · MC 스크린 5연속 클릭 → 모바일 화면 순서 **0→1→2→3→0 정확히 전진(역전 0)** · 호스트 화면 0→1→2→3→0 · `screenSeq` 동일 · **빠른 버스트 3클릭/120ms → 0→1→2→3(역전 0)·호스트 수렴** · 호스트 2클릭 → 모바일 3→0→1 · MC 상 건네기 → 양측 결과 고정·다음 클릭에 결과로 되돌아감 0회 · MC 🔄 기본 스크린 → 양측 main·`screenSeq` 동일·이후 클릭 0→1 · **C. PC 백그라운드 캐릭터 유지**(11)** — `staleMs=120000`·`awayStaleMs=600000` · hidden 시 **away:true 하트비트 정확히 1회**(타이머 전부 정지) · 모바일 `peers[0].away=true` 유지 · **62초 경과(기존 STALE_MS 25초 초과)에도 PC 피어·캔버스 계속 표시**(사라짐 0) · 동결 중 presence 쓰기 추가 0 · 복귀 시 away=false · `leaveRoom()` 즉시 삭제(문서 키 제거) · 콘솔 0 | **83 PASS / 0 FAIL** |
| v2.3 코어 회귀 ×3뷰포트 (`test_core_v24.py`) | 390·768·1280 — v2.0~v2.3 전체 기능 회귀(로열 골드 단일 테마·로비 🎵 BGM·조이스틱·감정표현·던지기·채팅·관리 5탭·무대 스크린 5종·드링크·기프트·방명록·티켓·포토월·상 건네기·저장 방지·가로 넘침 0) | **271 PASS / 0 FAIL** |
| 견고성 (`test_robust_v24.py`) | localStorage 차단·indexedDB 없음·모든 모달/패널 390 뷰포트 내부·SW 캐시 `online-awards-awards-v7` `?v=2.4`·오프라인 새로고침·오프라인 반응 | **38 PASS / 0 FAIL** |
| 온라인 2인 회귀 (`test_online_v24.py`) | PC 1280×800 호스트 ↔ 모바일 390×844 게스트(기기 시계 −120초 · Firebase 모킹) — v2.0~v2.3 온라인 기능 전체 회귀(MC 지정/해제·상 건네기·슬라이드 동기화·한도 초과 폴백 등) | **90 PASS / 0 FAIL** |
| **라이브 (GitHub Pages)** (`live_verify_v24.py`) | 390·768·1280 — HTTP 200·`version 2.4`·`?v=2.4` 5태그·로드 리소스 전부 `?v=2.4`·라이브 `assets/award.mp3` 200(115,420 B)·`bgm.m4a` 200(3,558,037 B)·`drumroll.mp3` 200(144,220 B)·`sw.js` `awards-v7`·SW 캐시 `online-awards-awards-v7` 만 존재(`?v=2.4` 에셋·award.mp3·drumroll.mp3 캐시·bgm.m4a 미캐시)·로비 회귀(테마 UI 없음·royal·🎵 BGM 버튼·Soon's BGM 크레딧)·`#awardAudio` 엘리먼트·**라이브 상 건네기 → award.mp3 실제 재생(4.164s·vol 0.70·calls.give+1·합성 voice 0)**·라이브 드럼롤 중 수상 → 드럼롤 정지 후 재생·🔇 무음→해제 재생·콘솔 0 | **54 PASS / 0 FAIL** |

**v2.4 합계: 로컬 482 PASS / 0 FAIL + 라이브 54 PASS / 0 FAIL.**

스크린샷(`downloads/online-awards-v2-4-shots/`): `v2.4_award_give_390.png`(로컬 상 건네기 순간) · `v2.4_live_map_390.png`(라이브 맵).

## 12. 검증 결과 (v2.5 · 로컬 + 라이브) — 8인 실전 최종 전수점검

Playwright(Chromium headless) 실측 — **모든 뷰포트(390×844 · 768×1024 · 1280×800)에서 페이지 콘솔 error/warning/pageerror/4xx/5xx 0건**(외부 임베드 요청은 테스트에서 스텁 처리). 테스트 스크립트: `tmp/awards-v25-qa/` · 결과 로그: `out_*.txt`.

| 스위트 | 내용 | 결과 |
|---|---|---|
| 정적 QA (`test_static_qa.py`) | JS 5파일 esprima 파싱 OK · i18n ko/en/ja/zh 각 353키 완전 대칭(누락·초과·빈 값 0 · 코드 사용 키 전부 존재) · index.html ID 92개 중복 0 · 버튼 30개 전부 참조(dead listener 0) · sw `CACHE_VERSION='awards-v8'`·`CORE_ASSETS` 49개 전부 실제 파일·`?v=2.5`·bgm.m4a 제외(미캐시 파일은 bgm.m4a 뿐) · 버전 태그 5개 `?v=2.5`·`VERSION='2.5'` · `firestore.rules` 무변경 · JSON.parse 4곳 전부 try/catch · localStorage 직접 접근 4곳 전부 ls* 래퍼 · innerHTML 43곳 사용자 값 미이스케이프 0 · dom.* 87개 전부 할당 · 1회성 바인딩 4종 각 1회 · 상한/만료 정리(confetti 420·projectiles 24·svReactions 8) · online.js `update` 8곳 전부 `updatedBy==auth.uid` · 에셋 set `k/v/by==uid` · delete/list 호출 0 | **38 PASS / 0 FAIL** |
| **8인 실전 온라인** (`test_8p_online.py`) — 주최자(1280, 0s) + 부MC(390, −120s) + 관객 6명(390/768/1280, +180s·−120s·0 혼합) · Firebase 모킹 + **firestore.rules awards 블록을 매 쓰기마다 대조하는 RulesBroker** | **A** 8명 입장·피어 7명·닉네임 정확·isOwner/⚙️ 경계·규칙 위반 0 · **B** 방장 MC 지정→해제 · 일반 관객 MC 버튼 3종 숨김+전용 함수 7종 차단+스크린 클릭 무반응 · **C** 8개 좌석 전원 착석(방향 up·좌석 동기화) · 드링크 50%→0%(자기·전원 피어 drink null 컵 제거) · **D** 부MC 스크린 5연속(800ms)→MC/주최자/+180s 관객/390 관객 모두 0→1→2→3→0 역전 0 · 버스트(3클릭/120ms) 전원 단조 전진·최종 index 3 일치 · 주최자 2클릭→3→0→1 추종 · **E** 주최자+부MC 동시 [다음 부문]x2 · [상 건네기]+[기본 스크린] · [기본 스크린]+[상 건네기] · [상 건네기 H]+[상 건네기 M] → 4케이스 모두 8명 `screenSeq`·화면 상태 완전 일치 수렴 · **F** 늦은 접속자: 수상 결과(최고의 순간 상·부MC 시상·무대 전체)·screenSeq·MC 목록·피어 8명·관객5 드링크(hotchoco 100%) 정확 수신, 기존 8명도 8피어 인식, 퇴장 시 7명 복귀 · **G** 새로고침 재접속: 자동 재입장·프로필/결과/MC/화면 유지·피어 중복 0·이후 전환 추종 · **H** 8명 동시 채팅 8건 전원·문서 8건 합집합 수렴 · HTML 태그 `<img onerror><script>`·이모지·80자 문구: 텍스트 그대로·DOM 주입 0·`__xss` 미실행·가로 넘침 0 · **H2** 8명이 감정표현 8종 동시→전원 나머지 7명 버블 정확 · 8명 동시 꽃/토마토→전원 projectiles 8 · **I** 특수문자 행사명 `<b>"A&B'</b> 🏆 <img onerror>`: 8명 HUD·로비 원문·자식 요소 0·가로 넘침 0 · **J** PC 호스트 다른 창(hidden+타이머 동결) 62초: away 하트비트 1회·7명 전원 유지(사라짐 0)·쓰기 추가 0·복귀 away=false·`leaveRoom` 즉시 7명 퇴장+presence 키 삭제 · **K** 옛 방 seq 4→새 방 seq 1 재입장 게스트 현재 화면 정확 수신+이후 추종 · 콘솔 0/8클라이언트 · 규칙 permission-denied 0 | **57 PASS / 0 FAIL** |
| **오디오 충돌 전수** (`test_audio.py`) — 자동재생 허용 온라인 4인 + 기본 정책(차단) 게이트 | 로비 4명 BGM 자동재생·버튼 상태 공유 · 입장 후 끊김 0 · 기기별 🎵 OFF/ON 독립·HUD/로비 버튼 함께 갱신 · 🔇 SFX 독립 · YouTube 설정→4명 미니 186×105·BGM pause(held)·`elementFromPoint`=iframe·HUD 겹침 0 · 기기별 미니 닫기→그 기기만 복귀 · 제목→4명 복귀 · 무대 보기(YouTube) BGM pause·svg iframe·▶ 힌트·미니 숨김 · 🎬 영상 창 열기/닫기(플레이어 1개) · **두구두구→상 건네기→두구두구→부MC 수여**: 4명 전원 드럼롤 pause+currentTime 0·award.mp3 재생·재시작 상호 정지·합성 voice 0 · 관객2 🔇 재생 중 award 즉시 정지·BGM 유지·다른 3명 정상 · BGM OFF는 SFX 독립 · **NotAllowedError**: 로비 부팅 blocked·errors 0 → 첫 터치 1번 재생 · 드럼롤/수상 blocked+합성 폴백 voice 활성·calls 1 → 해제 후 실제 MP3 · **NotSupportedError**: BGM/drum/award unavailable·errors 1·합성 폴백·다음 이벤트 바로 합성 · 콘솔 0 | **38 PASS / 0 FAIL** |
| **시각·레이아웃·입력 엣지 ×3뷰포트** (`test_local_edges.py`) | 390·768·1280 — 상단 HUD 7버튼 표시·겹침 0·뷰포트 내부 · 조이스틱 드래그 이동/1280 키보드 · 하단 도크 8감정표현+던지기 · 감정표현 8종 문구·bounce · 꽃 연타 6→1회(600ms 쿨타임)·토마토 1회·연출 소멸 · 무대 보기 캔버스·8버튼·감정표현 배지(내/원격)·2.6초 소멸 · 드링크 100→25→0% 픽셀 기준선 컵 제거·재주문 · 연단 뒤 가림(크림 픽셀 <0.12)·앞(<0.35↑)·뒤 통로 통과·받침대 차단은 회귀 · 채팅 HTML 태그/80자/공백·패널 넘침 0 · **미니 186×105 + 모달 9종(티켓·기프트·방명록·포토월·관리·온라인·상 건네기·스크린 조작·드링크)**: 뷰포트 내부·가로 넘침 0·미니 위를 모달이 덮음(클릭 투과 0) · 모달 30회 반복 열기/닫기 잔여 노드 0 · 특수문자 행사명 HUD/로비 원문·자식 0 · **빈 부문**(전체 삭제→발표 false 에러 0) · **후보 없음** 새 부문(특수문자) 추가→두구두구→상 건네기 옵션 1+직접입력 · 콘솔 0 | **99 PASS / 0 FAIL** |
| **견고성 추가** (`test_robust_extra.py`) | localStorage 예외 차단(부팅·입장·감정표현·채팅·방명록·관리 저장·🔊/🎵 토글·온라인 방 생성) · 깨진 JSON 저장값 9종→기본값 부팅 · 타입 불일치 저장값→정규화(title "12345"·기본 awards 4·seq 0·mcUids []·announce 숫자→문자열·sfx/bgm off)·null/[] →안전 · SW `awards-v8` 만 존재·`?v=2.5` 코드+drumroll+award 캐시·bgm 미캐시 · 오프라인 재로드 부팅·입장·감정표현·화면 설정·BGM 요청 0(offline 대기) · `?room=ZZZZ-9999` 없는 방 안내 후 로컬 플레이 · `?awards=bad`/`?room=`/`?awards=`/`?room=ABC` 조용히 로컬 · `?cafe=` 생카 파라미터 무시(요청 0) · 온라인 모달 빈 코드/`!!ab`→AB 정규화/없는 방 코드 안내 · 콘솔 0 | **27 PASS / 0 FAIL** |
| v2.4 회귀 4종 (버전 문자열만 v2.5로 갱신해 재실행) | `test_core_v25.py` 271 PASS · `test_robust_v25.py` 38 PASS · `test_online_v25.py` 90 PASS · `test_v25_features.py`(v2.4 신규 기능 회귀: award.mp3·MC 깜빡임·away presence) 83 PASS | **482 PASS / 0 FAIL** |
| **라이브 (GitHub Pages)** (`live_verify_v25.py`) | 390·768·1280 — HTTP 200·`version 2.5`·`?v=2.5` 5태그·로드 리소스 전부 `?v=2.5`·`sw.js` `awards-v8`·SW 캐시 `online-awards-awards-v8` 만 존재(`?v=2.5` 에셋·award.mp3·drumroll.mp3 캐시·bgm.m4a 미캐시)·로비(테마 UI 없음·royal·🎵 BGM·Soon's BGM 크레딧)·`#awardAudio`·라이브 상 건네기→award.mp3 재생(4.164s·0.70·합성 voice 0)·드럼롤 중 수상→드럼롤 정지 후 재생·🔇 무음→해제 재생·콘솔 0 | **54 PASS / 0 FAIL** |

**v2.5 합계: 로컬 741 PASS / 0 FAIL + 라이브 54 PASS / 0 FAIL.**

#### v2.5 버그 재현 → 수정 증거

| 상황 | 수정 전 (v2.4) | 수정 후 (v2.5) |
|---|---|---|
| 8명이 동시에 채팅 전송 | Firestore 문서에 **1건만** 남음 · 클라이언트별 1~3건(유실) | 8명 전원·문서 **8건** 합집합 수렴 |
| 2명이 0 / 200 / 350ms 간격으로 채팅 | 문서에 1건만 남음(늦은 쪽이 덮어씀) | 모든 간격에서 2건 수렴 |
| 옛 방 seq 2 → 새 방(seq 1)에 게스트 재입장 | 새 방 화면 무시, **옛 방 발표 화면(seq 2) 계속 표시** | 새 방 현재 화면(따뜻한 한마디 상·seq 1) 정확히 수신 |
| 8명이 감정표현 8종 동시 | 2/7명 말풍선이 presence 스냅샷에 지워짐 | 8명 전원 나머지 7명 버블 정확 |

스크린샷(`downloads/online-awards-v2-5-shots/`): `v2.5_live_map_390.png`(라이브 v2.5 맵).

---

### 부사회자 스크린 깜빡임 재현·수정 증거 (`tmp/awards-v24/repro_mc_flicker.py`)

같은 모의 브로커에서 수정 전 코드로 재현한 결과(모바일 390×844 MC · 클릭 간격 800ms):

| 상황 | 수정 전 (v2.3) | 수정 후 (v2.4) |
|---|---|---|
| MC가 스크린 4번 클릭 | 모바일 화면 `0 → 1 → 0 → 1 → 2 → 1` (**이전↔다음 2회 역전**) · 두 번째 클릭에서 호스트는 1인데 모바일은 0으로 되돌아감 | `0 → 1 → 2 → 3` (**역전 0**) · 호스트와 동일 |
| 클릭 후 `cursor` | 낡은 스냅샷이 `cursor`까지 되돌려 다음 클릭이 같은 부문 반복 | 로컬 커서 유지 → 매 클릭 +1 |

원인: 부사회자(비주최자)의 전환이 `keys.fx.<uid>` → 방장 → `keys.meta`(700ms 디바운스) 되돌림으로 전달되는 동안, **이미 지나간 전환의 `keys.meta` 스냅샷이 게스트에게 늦게 도착해 `applyRemoteMeta` 가 그대로 덮어씀**(모바일 지연 + 기기 시계 차이로 `announce.ts` 가 달라 dedupe 실패). 수정: `meta.screenSeq` 단조 증가 순서 번호 + 게스트의 낡은 스냅샷 화면 되돌림 금지.

---

### 버그 재현 증거 (v1.1 · `repro_v11.py`)

같은 모의 브로커에서 **v1.1(직전 커밋) 소스**로 재현한 결과:

| 상황 | v1.1 결과 | v2.0 결과 |
|---|---|---|
| 모바일 시계 −120초로 입장 | **PC 호스트가 그 손님을 보지 못함** (`peers 0`, 곧 방장 유령 정리가 삭제) | 서로 보임 (양방향 유지) |
| 모바일 시계 ±30~120초에서 부문 발표 | **컨페티 0회** (fx 유효시간 `Date.now()-fx.ts` 가 0~20초를 벗어남) | 컨페티·스크린 플래시·연단 자막 정상 |

---

## 13. 검증 결과 (v2.6 · 로컬 + 라이브) — 채팅 50개 핑퐁 수정 · 전용 Firebase 프로젝트 분리

Playwright(Chromium headless) 실측 — 모든 스위트에서 페이지 콘솔 error/warning/pageerror/4xx/5xx 0건. 테스트 스크립트: `tmp/awards-v26-qa/` · 로그 `out_*.txt`.

| 스위트 | 내용 | 결과 |
|---|---|---|
| 정적 QA (`test_static_qa.py`) | esprima 5파일 파싱 · i18n 4언어 353키 완전 대칭 · index.html ID 92 중복 0 · 버튼 30 전부 참조 · `sw.js` `CACHE_VERSION='awards-v9'`·`CORE_ASSETS` 49개 실제 파일·`?v=2.6` · `VERSION='2.6'` · **`firebase-config.js` 전용 프로젝트 `online-awards-c49bb` 값 전부 일치·기존 `saengka-online` 프로젝트 값 잔존 0** · **`firestore.rules` `awards/{roomCode}` 보안 조건 그대로 + `saengka/` 블록 없음** · v2.6 채팅 수정 코드(`_at` 정렬 제거·`CHAT_EVICT_MAX=300`·`CHAT_REPAIR_MAX_TRIES=2`·`c.uid !== myId`·`resetChatRepairState`·`chatStateRoom`) · JSON.parse 4곳 try/catch · innerHTML 미이스케이프 0 · update 8곳 `updatedBy==auth.uid` | **40 PASS / 0 FAIL** |
| **채팅 50개 핑퐁 재현·차단** (`test_chat50_pingpong.py`) — 8명(주최자 1280 + 게스트 7명 390/768/1280, 시계 −120s/+180s/0 혼합) · Firebase 모킹 · 규칙 대조 브로커 · **패널 연 주최자·관객2 포함 8명 DOM MutationObserver** | **T1** 8명 동시 전송 1파도 8건 → 8명 전원·문서 8건 보존, 전원 순서 동일, 정착 후 2.2초 추가 pushChat 0 · **T1b** 2명 0/200/350ms 간격 6건 전원 보존 · **T2** 8명×8파도=64건 동시 전송(누적 78건>50) → **정착 후 조용한 창 2.6초 추가 pushChat 0회·keys.chat 원격 쓰기 0회·채팅 DOM Mutation 0건**, 8명 전원 같은 길이(≤50)·**순서 100% 동일(id 배열 완전 일치)·원격 문서와 동일**, evicted 기록 > 0 · **T2d** 순차 전송으로 정확히 50개 채움 · **T2c** 만석(50) 상태 8명 동시 8건 → 조용한 창 2.6초 push/write/DOM 0, 8명 50개 순서 일치·문서 일치, **재전송 시도 메시지당 최대 2회 이하** · **T3a/3b** 같은 50개 스냅샷 반복(ts만 변경·동일 재쓰기) → DOM Mutation 0·pushChat 0·원격 쓰기 0 · **T4** `leaveRoom` → evicted·repairTries·방 코드 초기화, 재입장 후 50개 순서 유지 · 규칙 permission-denied 0 · 콘솔 0 | **28 PASS / 0 FAIL** |
| **8인 실전 온라인 회귀** (`test_8p_online.py`) — 주최자+부MC+관객 6명 · 시계 −120s/+180s/0 | 8명 입장·피어 7명·닉네임 정확(시계 오차 무관) · MC 지정/해제·권한 경계(버튼 3종 숨김·전용 함수 7종 차단) · 8좌석 착석·드링크 50%→0% 컵 제거 · 부MC 스크린 5연속+버스트 `screenSeq` 역전 0·전원 일치 · 주최자+부MC 동시 조작 4케이스 수렴 · 늦은 접속자(수상 결과·MC·드링크·피어 8명) · 새로고침 재접속 유지 · 감정표현 8종·던지기 8개 동시 · **8명 동시 채팅 8건 → 8명 전원·문서 8건 합집합 수렴(유실 0)** · HTML/긴 문구 XSS 0 · 특수문자 행사명 원문 · PC 호스트 다른 창(62초 `away`) 7명 유지→복귀→`leaveRoom` 즉시 퇴장 · 다른 방 옛 `screenSeq` 재입장 게스트 정상 수신 · 규칙 위반 0·콘솔 0 | **57 PASS / 0 FAIL** |
| **오디오 회귀** (`test_audio.py`) | 로비/HUD BGM · YouTube 미니·무대 보기·영상 창 pause/복귀 · 드럼롤↔award.mp3 상호 정지 · 기기별 🔇 독립 · NotAllowed/NotSupported 폴백 | **38 PASS / 0 FAIL** |
| **시각·레이아웃·입력 엣지 ×3뷰포트** (`test_local_edges.py`) | HUD 7버튼 · 조이스틱 · 8감정표현+배지 · 연타 쿨타임 · 드링크 0% 컵 제거 · 연단 Y-sort · HTML 태그 채팅 · 미니 플레이어+모달 9종 · 빈 부문/특수문자 행사명 · 콘솔 0 | **99 PASS / 0 FAIL** |
| **견고성 추가** (`test_robust_extra.py`) | localStorage 예외 차단 · 깨진/타입불일치 JSON 부팅 · SW `awards-v9` 캐시·오프라인 재로드 · 잘못된 `?room/?awards/?cafe=` · 온라인 모달 코드 정규화/없는 방 안내 · 콘솔 0 | **27 PASS / 0 FAIL** |
| v2.5 회귀 4종 (버전 문자열만 v2.6으로 갱신해 재실행) | `test_core_v25.py` 271 PASS · `test_robust_v25.py` 38 PASS · `test_online_v25.py` 90 PASS · `test_v25_features.py` 83 PASS | **482 PASS / 0 FAIL** |
| **라이브 (GitHub Pages)** (`live_verify_v26.py`) — 390·768·1280 | HTTP 200 · `window.Awards.version == 2.6` · `?v=2.6` 5태그·로드 리소스 전부 `?v=2.6` · `sw.js` `CACHE_VERSION='awards-v9'` · SW 캐시 `online-awards-awards-v9` 만 존재(`?v=2.6` 에셋·award.mp3·drumroll.mp3 캐시 · bgm.m4a 미캐시) · **라이브 `firebase-config.js`·`AWARDS_FIREBASE_CONFIG.projectId == online-awards-c49bb` (기존 saengka-online 프로젝트 값 0건)** · 로비(테마 UI 없음·royal·🎵 BGM·Soon's BGM 크레딧) · `#awardAudio` · 상 건네기 → award.mp3 재생(4.164s·0.70·합성 voice 0) · 드럼롤 중 수상 → 드럼롤 정지 후 재생 · 🔇 무음→해제 재생 · 콘솔 0 | **60 PASS / 0 FAIL** |

**v2.6 합계: 로컬 771 PASS / 0 FAIL + 라이브 60 PASS / 0 FAIL.** (라이브 파일 8종 로컬=라이브 SHA-256 동일 · GitHub Pages 빌드 `built`)

#### 채팅 50개 핑퐁 재현 → 수정 증거 (`tmp/awards-v26-qa/test_chat50_pingpong.py`, 8명 · 64건 동시 전송 후 정착)

| 지표 (정착 후 조용한 창 2.6초) | 수정 전 (v2.5) | 수정 후 (v2.6) |
|---|---|---|
| 추가 pushChat 호출 (8명) | 클라이언트당 8~10회 (계속) | **0회** |
| `keys.chat` 원격 덮어쓰기 | 37회 | **0회** |
| 채팅 DOM Mutation (8명) | 800~1000건 | **0건** |
| 8명 채팅 순서 일치 | 불일치 (문서와도 불일치) | **100% 동일 · 원격 문서와 동일** |
| 8명 동시 전송 1파도 보존 | 8건 유지(순서는 클라이언트마다 달랐음) | **8건 전원 보존 · 순서 동일** |

스크린샷(`downloads/online-awards-v2-6-shots/`): `v2.6_chat50_stable_1280.png`(주최자 1280×800 · 채팅 헤더 `채팅 (50)` · 50개 항목 안정 표시).

---

## 14. 검증 결과 (v2.7 · 로컬 + 라이브) — 🏆 공동수상(다중 수상자 선택)

Playwright(Chromium headless) 실측 — 모든 스위트에서 페이지 콘솔 error/warning/pageerror/4xx/5xx 0건. 테스트 스크립트: `tmp/awards-v27-qa/` · 로그 `out_*.txt`.

| 스위트 | 내용 | 결과 |
|---|---|---|
| 정적 QA (`test_static_qa.py`) | esprima 5파일 파싱 · i18n 4언어 359키 완전 대칭(신규 7키 포함) · index.html ID 92 중복 0 · 버튼 30 전부 참조 · `sw.js` `CACHE_VERSION='awards-v10'`·`CORE_ASSETS` 49개 실제 파일·`?v=2.7` · `VERSION='2.7'` · `firebase-config.js` 전용 `online-awards-c49bb` 그대로 · `firestore.rules` 무변경 · 채팅 50개 핑퐁 수정 코드 유지 · innerHTML 미이스케이프 0 · update 8곳 `updatedBy==auth.uid` | **40 PASS / 0 FAIL** |
| **🏆 공동수상 실측** (`test_joint_award_v27.py`) — 5명(주최자 1280 + 게스트 4명 390/768/1280/390, 부MC 망고 390) · Firebase 모킹 · 규칙 대조 브로커 | **A** 체크박스 모달(무대 전체·나·접속자 4명, 기본 무대 전체) · 개별 선택 시 무대 전체 자동 해제 · 2명 체크 → `🤝 공동수상 2명 — 지좐 · 별이` · 무대 전체↔개별 배타 · **B** 2명 공동수상 → `fx.targetUids/targetNicks/joint` + 하위 호환 `targetUid/targetNick`(지좐 · 별이) · 5명 전원 `screenResult.winner/winners/joint` · 토스트`공동수상 · 최고의 순간 상 — 지좐 · 별이` · 채팅 공지 동일 · 컨페티 · 트로피 2명 · `award.mp3` 5명 전원 +1 · `keys.meta.result` winners 저장 · **C** 부MC(390) 3명 공동수상 → `망고 · 지좐 · 별이` · 390 모달 넘침 0 · 스테이지 스크린 spy(공동수상 배지 + 세 이름 한 줄 · 모든 텍스트 298..662×86..244 안 — 잘림·넘침 0) · 무대 보기 카드 `🏆 공동수상 · 망고 · 지좐 · 별이` · **D** 늦은 접속자 winner 합성 문자열+winners 배열+joint 복원 · **E** 게스트 지좐 새로고침 재입장 → 공동수상 결과 유지 · **F** 1명 단독(공동수상 표기 0 · 기존과 동일한 winner/문구 · 스크린 `🏆 달이` 한 줄 · 트로피 1명) · 무대 전체 회귀 · 호출 호환 `doGiveAward(award, uid, msg)` · `doGiveAward(award, [uid1,uid2], msg)` · `{targetUid}` 객체 · **G** 8명 12자 긴 이름 → winners 8명 · winner 200자 잘림 없음 · 이름 8개 전부 줄바꿈 표시 · 글자 자동 축소(15px 미만) · 영역 안(잘림 0) · **H** 일반 관객 모달·배열/객체/위치 호출 전부 false · **I** 콘솔 0 · 규칙 permission-denied 0 | **47 PASS / 0 FAIL** |
| **채팅 50개 핑퐁 회귀** (`test_chat50_pingpong.py`) — 8명 | 정착 후 조용한 창 2.6초 추가 pushChat 0회 · keys.chat 원격 쓰기 0회 · 채팅 DOM Mutation 0건 · 8명 50개 순서 100% 동일·문서 일치 · 만석 재전송 메시지당 최대 2회 · leaveRoom 초기화 · 콘솔 0 | **28 PASS / 0 FAIL** |
| **8인 실전 온라인 회귀** (`test_8p_online.py`) | 8명 입장·MC·좌석·드링크·부MC 스크린 깜빡임 0·동시 조작 수렴·늦은 접속자·새로고침·감정표현/던지기/채팅 수렴·XSS 0·away 62초·옛 screenSeq 재입장 · 규칙 위반 0 · 콘솔 0 | **57 PASS / 0 FAIL** |
| **오디오 회귀** (`test_audio.py`) | 로비/HUD BGM · YouTube pause/복귀 · 드럼롤↔award.mp3 상호 정지 · SFX 토글 · 폴백 | **38 PASS / 0 FAIL** |
| **시각·레이아웃·입력 엣지 ×3뷰포트** (`test_local_edges.py`) | HUD 7버튼 · 조이스틱 · 감정표현/던지기 · 드링크 · 연단 · 모달 9종(상 건네기 다중 선택 포함) 가로 넘침 0 · 콘솔 0 | **99 PASS / 0 FAIL** |
| **견고성 추가** (`test_robust_extra.py`) | localStorage 예외 · 깨진 JSON · SW `awards-v10` 캐시·오프라인 재로드 · 잘못된 파라미터 · 콘솔 0 | **27 PASS / 0 FAIL** |
| v2.5 회귀 4종 (버전 문자열만 v2.7로 갱신 + 상 건네기 대상 선택을 체크박스로 갱신해 재실행) | `test_core_v25.py` 271 PASS · `test_robust_v25.py` 38 PASS · `test_online_v25.py` 90 PASS · `test_v25_features.py` 83 PASS | **482 PASS / 0 FAIL** |
| **라이브 (GitHub Pages)** (`live_verify_v27.py`) — 390·768·1280 | HTTP 200 · `version == 2.7` · `?v=2.7` 5태그·로드 리소스 전부 `?v=2.7` · `sw.js` `awards-v10` · SW 캐시 `online-awards-awards-v10` 만 존재(`?v=2.7` 에셋·award.mp3·drumroll.mp3 캐시 · bgm.m4a 미캐시) · 라이브 `AWARDS_FIREBASE_CONFIG.projectId == online-awards-c49bb` · 로비 회귀 · 상 건네기 모달 체크박스(무대 전체+나 · 체크 시 안내) · 라이브 공동수상(`소영 · 망고` · winners/joint · flash · 트로피 2 · award.mp3 +1 · 채팅 공지 · 무대 보기 카드 `🏆 공동수상`) · award.mp3 재생·드럼롤 정지·SFX 토글 · 콘솔 0 | **75 PASS / 0 FAIL** |

**v2.7 합계: 로컬 818 PASS / 0 FAIL + 라이브 75 PASS / 0 FAIL.** (라이브 파일 8종 로컬=라이브 SHA-256 동일 · GitHub Pages 빌드 `built`)

스크린샷(`downloads/online-awards-v2-7-shots/`): `v2.7_give_multi_modal_390.png`(부MC 390×844 · 3명 체크한 공동수상 안내) · `v2.7_joint_award_screen_1280.png`(주최자 무대 보기 1280×800 · `🏆 공동수상` 배지 + `망고 · 지좐 · 별이` + 무대 보기 카드) · 라이브 추가 `v2.7_live_joint_stage_1280.png` · `v2.7_live_map_390.png`.

---

## 8. 범위 메모

- **v2.7 (2026-12-30)**: 🏆 공동수상(다중 수상자 선택) — 상 건네기 체크박스 다중 선택(무대 전체 옵션 유지·1명은 기존 단독과 동일) · `targetUids`/`targetNicks`/`joint` + 하위 호환 `targetUid`/`targetNick` · `🏆 공동수상` 배지 + 수상자 전원 이름 자동 줄바꿈·축소(잘림 0) · 전원 트로피·컨페티·award.mp3 · `meta.result.winners` 배열 동기화(늦은 접속자·새로고침 복원). `?v=2.7` · `CACHE_VERSION='awards-v10'` · `VERSION='2.7'`. `firestore.rules`·`firebase-config.js` 무변경. 무료(0원)만 사용.
- **v2.6 (2026-12-30)**: 💬 채팅 50개 핑퐁(무한 재정렬) 근본 수정 — 원격 순서 단일 기준(`_at` 정렬 제거) · `evictedChatIds`(300 FIFO)로 50개 밖 메시지 부활 차단 · 원격에 없는 **내 메시지만** 최대 2회(창이 찬 상태) 재전송 · 남의 메시지 재전송 0 · `renderChatPanel` 변경 시에만 갱신. 🔥 전용 무료 Firebase 프로젝트 **`online-awards-c49bb`** 로 분리(`firebase-config.js` 교체 · `firestore.rules` awards 단독 · 생카 무변경). `?v=2.6` · `CACHE_VERSION='awards-v9'` · `VERSION='2.6'`. 무료(0원)만 사용.
- **v2.5 (2026-12-30)**: 8인 실전 전수점검에서 발견한 실제 버그 3건 최소 수정 — 동시 채팅 유실 복구(최근 15초 내 원격에 없는 내 메시지 재전송 → 합집합 수렴) · 다른 방의 옛 `screenSeq` 가 새 방 화면을 막던 재입장 게스트 버그 수정(방 코드 바뀐 게스트 화면 상태 초기화) · 감정표현 fx 말풍선이 빈 presence 스냅샷에 덮이던 문제 보호(2.5초). `?v=2.5` · `CACHE_VERSION='awards-v8'` · `VERSION='2.5'`. `firestore.rules`·`online.js`·`i18n.js`·`styles.css` 무변경. 무료(0원)만 사용.
- **v2.4 (2026-12-30)**: 🏆 상 수령(상 건네기·수상) 효과음 = 실제 MP3(`assets/award.mp3` · 4.164s · 48kHz stereo · 115,420 B · 사용자 제공 원본 그대로 · 볼륨 0.70 · 드럼롤 재생 중이면 정지 후 재생 · 실패 시 합성 팡파르 폴백 · `awards-v1_sfx` 음소거 연동) · 📱 부사회자(지정 MC) 스크린 클릭 깜빡임 근본 수정(`meta.screenSeq` 단조 증가 순서 번호 · 낡은 스냅샷이 낙관적 화면 전환을 되돌리지 않음 · `firestore.rules` 무변경) · 🖥️ PC 다른 창 사용 중 캐릭터 유지(presence `away` 플래그 · `STALE_MS` 120초 · `away` 피어 10분 · 숨김 시 away 하트비트 1회 · `presenceSeen` 로컬 시계 오차 방어 유지). `?v=2.4` · `CACHE_VERSION='awards-v7'` · `VERSION='2.4'`. `firestore.rules` 무변경. 무료(0원)만 사용.
- **v2.3 (2026-12-30)**: 기본(로열 골드 · 레드·골드) 테마 단일 고정 — `🎨` 테마 버튼·테마 선택 UI 제거, 예전 저장값·외부 값 무시, 타 테마 CSS/i18n 정리 · 로비(첫 화면) 진입 즉시 내장 BGM 재생 시도(자동재생 허용 시 바로 · `NotAllowedError` 차단 시 콘솔 0으로 대기 → 로비 `🎵 BGM` 버튼/화면/`입장` 버튼 첫 터치 1번에 재생) · 로비 `🎵 BGM` 제어 버튼(ON/OFF + 재생 중 표시 · 맵 HUD `🎵` 과 `awards_v1_bgm` 공유 · 기기별 독립). `?v=2.3` · `CACHE_VERSION='awards-v6'` · `VERSION='2.3'`. `firestore.rules` 무변경. 무료(0원)만 사용.
- **v2.2 (2026-12-30)**: 내장 BGM(`assets/bgm.m4a` · 반복재생 · 🎵 토글 · YouTube 연동 pause/복귀 · 출처 표기) · 🥁 두구두구 실제 드럼롤 MP3(`assets/drumroll.mp3` · 실패 시 합성 폴백) · 기본 스크린 = 행사 정보 메인 화면(`meta.screenMode` · 온라인 동기화 · 상 이름·후보·수상자 미표시) · 유튜브 미니 플레이어 생카 스타일 개편(큰 16:9 iframe + 1줄 컨트롤 바 · 접기 가시 pip). `?v=2.2` · `CACHE_VERSION='awards-v5'` · `VERSION='2.2'`. `firestore.rules` 무변경(`meta.screenMode` 는 기존 `keys.meta` 안). 무료(0원)만 사용.
- **v2.1 (2026-12-30)**: Web Audio 합성 효과음 13종 + 🔊/🔇 토글 · 수상 결과 스크린 고정 · 두구두구 발표(후보·순서 변경) · 🎛️ 스크린 조작 패널 · 무대 보기 플로팅 감정표현 배지 · YouTube 하단 잘림 수정 + 🎬 영상 창/↗ 유튜브에서 열기 + 미니 BGM 바 · 연단 뒤 통로 Y-sort · 드링크 0% 컵 제거 · 수상 소감 버튼 제거 · '게스트' 닉네임 깜빡임 수정. `?v=2.1` · `CACHE_VERSION='awards-v4'` · `VERSION='2.1'`.
- **v2.0 (2026-12-30)**: 위 6대 업그레이드 + 모바일 상대 안 보임 버그 근본 수정. `?v=2.0` · `CACHE_VERSION='awards-v3'` · `VERSION='2.0'`. 무료(0원)만 사용. 기존 `saengka-online`/`myroom-coop-pwa` 파일·저장소·Firebase 규칙은 수정하지 않았습니다.
- **v1.1 (2026-12-29)**: 로비 하단 겹침 수정 · VIP 초대권 안내 줄바꿈 정리 · GitHub Pages 라이브.
- **v1.0**: 로컬 완성본 + 검증 (390 PASS / 0 FAIL).
