/* ==========================================================================
   온라인 시상식 무대 — 무료 Firebase 실시간 온라인 설정 파일 (v2.6)
   --------------------------------------------------------------------------
   · v2.6 — 온라인 시상식 전용 무료 Firebase Spark 프로젝트 `online-awards-c49bb` 로 분리했습니다.
     → 온라인 생카(saengka-online)와 프로젝트가 달라 무료 일일 한도(읽기 5만/쓰기 2만)를
       서로 나눠 쓰지 않습니다. (0원 · 무료 Spark)
     (apiKey·projectId 등은 비밀번호가 아니라 앱을 식별하는 공개 값이에요.)
   · 데이터는 Firestore 컬렉션 `awards/` 만 사용합니다.
       · 온라인 시상식: awards/{방코드}  + awards/{방코드}/assets/{이미지키}
     → 방 코드 형식은 XXXX-XXXX 입니다.
   · 실제 접근 보호는 Firestore 보안 규칙(firestore.rules)으로 해요.
   · ★ 처음 한 번 준비 (전용 프로젝트 규칙 게시):
       1) Firebase 콘솔(https://console.firebase.google.com) → 프로젝트 online-awards-c49bb
       2) Authentication → Sign-in method → "익명(Anonymous)" 사용 설정
       3) Firestore Database → 규칙(Rules) 탭 → 이 저장소의 firestore.rules 전체
          (awards/{roomCode} 블록만 들어 있는 전용 규칙)를 그대로 붙여넣고 [게시(Publish)]
   · 설정이 비어 있거나 규칙이 아직 게시되지 않았거나 오프라인이어도
     앱은 '로컬 모드'(이 기기에만 저장)로 100% 에러 없이 동작합니다.
   ========================================================================== */
window.AWARDS_FIREBASE_CONFIG = {
  apiKey: "AIzaSyC8mYp-3FViYsT1PHNzuMsmFfpYtae_D2M",
  authDomain: "online-awards-c49bb.firebaseapp.com",
  projectId: "online-awards-c49bb",
  storageBucket: "online-awards-c49bb.firebasestorage.app",
  messagingSenderId: "411369276556",
  appId: "1:411369276556:web:3f749c6a7b48b7a47227a9"
};
