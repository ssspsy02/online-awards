/* ==========================================================================
   온라인 시상식 무대 — 무료 Firebase 실시간 온라인 설정 파일 (v1.1)
   --------------------------------------------------------------------------
   · 온라인 생카(saengka-online)와 같은 무료 Firebase Spark 프로젝트를 재사용합니다. (0원)
     → 설정 값은 `exports/saengka-online/firebase-config.js` 와 완전히 동일한 공개 값입니다.
       (apiKey·projectId 등은 비밀번호가 아니라 앱을 식별하는 공개 값이에요.)
   · 데이터는 Firestore 컬렉션으로 100% 분리합니다.
       · 온라인 시상식: awards/{방코드}  + awards/{방코드}/assets/{이미지키}
       · 온라인 생카  : saengka/{방코드} (건드리지 않음)
     → 방 코드 형식은 XXXX-XXXX 로 서로 겹치지 않게 관리해 주세요.
   · 실제 접근 보호는 Firestore 보안 규칙(firestore.rules)으로 해요.
   · ★ 처음 한 번 준비 (통합 규칙 게시):
       1) Firebase 콘솔(https://console.firebase.google.com) → 프로젝트 saengka-online
       2) Authentication → Sign-in method → "익명(Anonymous)" 사용 설정 (생카와 공용)
       3) Firestore Database → 규칙(Rules) 탭 → 이 저장소의 firestore.rules 전체
          (saengka/{cafeCode} 블록 + awards/{roomCode} 블록이 함께 들어 있는 통합본)를
          그대로 붙여넣고 [게시(Publish)]
   · 설정이 비어 있거나 규칙이 아직 게시되지 않았거나 오프라인이어도
     앱은 '로컬 모드'(이 기기에만 저장)로 100% 에러 없이 동작합니다.
   ========================================================================== */
window.AWARDS_FIREBASE_CONFIG = {
  apiKey: "AIzaSyCCkZXfv2fe6yCI1YeHgBcT84A9OW6wZw0",
  authDomain: "saengka-online.firebaseapp.com",
  projectId: "saengka-online",
  storageBucket: "saengka-online.firebasestorage.app",
  messagingSenderId: "875316644840",
  appId: "1:875316644840:web:57cffe2d825c9c6698f25d"
};
