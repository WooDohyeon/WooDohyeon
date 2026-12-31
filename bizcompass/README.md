# OZ BizLab

창업의 방향을 찾다 — 정부지원사업 로드맵, 준비서류, 실무 레퍼런스, 계약 서식을 모은 창업 정보 사이트입니다.

## 실행

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run build
```

빌드 결과는 `dist/` 폴더에 만들어지며, 정적 호스팅(Vercel, Firebase Hosting 등) 어디에나 올릴 수 있습니다.
Vercel 프로젝트는 Root Directory 를 `bizcompass` 로 지정해 연결하며, 빌드 설정은 `vercel.json` 에 있습니다.
도메인 루트가 아닌 하위 경로에 올릴 때는 `BASE_PATH=/경로/ npm run build` 로 빌드합니다.

## 페이지

| 주소 | 내용 | 데이터 |
| --- | --- | --- |
| `/` | 메인 | 아래 페이지 내용을 요약 |
| `/programs/` | 정부지원사업 로드맵 | `src/data/roadmap.js` |
| `/programs/notices/` | 지원사업 공고 | **공공데이터포털 API** (기업마당 · K-Startup) |
| `/programs/documents/` | 준비서류 | `src/data/documents.js` |
| `/bizplan/` | **사업계획서 작성** (별도 공간) 메인 (누구나) | `src/data/plan.js` |
| `/bizplan/write/` | 사업계획서 작성 툴: 내 문서 · 작성 · 미리보기 (승인된 회원: 수강생 · 수료생) | Realtime Database `businessPlans/{uid}` |
| `/references/` | 레퍼런스 | **Firebase Realtime Database** |
| `/forms/`, `/forms/view/?id=…` | 서식 | **Firebase Storage** |
| `/signup/`, `/login/` | 회원가입 · 로그인(내 계정) | **Firebase Authentication** + Realtime Database |
| `/admin/` | 관리자 페이지: 회원 승인 관리, 수익화 프로젝트 신청서 목록 (관리자 계정으로 따로 로그인) | Realtime Database `users`, `applications` |
| `/bizcare/` | **OZ BizCare** (수료생 공간) 메인 | `src/data/bizcare.js` |
| `/bizcare/programs/` | 수료생 프로그램 | `src/data/bizcare.js` |
| `/bizcare/programs/monetization/` | 수익화 프로젝트 상세페이지 (3주 온라인 커리큘럼) | `src/data/bizcare.js` 의 `MONETIZATION` |
| `/bizcare/programs/monetization/apply/` | 수익화 프로젝트 신청서 작성 (승인된 회원만) | Realtime Database `applications/monetization-camp/{uid}` |
| `/bizcare/programs/research/` | 사업 리서치 프로젝트 상세페이지 (4주, 매주 기업 2곳 분석 · 발표) | `src/data/bizcare.js` 의 `RESEARCH` |
| `/bizcare/programs/nxr-lab/` | NXR-LAB 상세페이지 (3개월 오프라인 상주) | `src/data/bizcare.js` 의 `NXR_LAB` |
| `/bizcare/programs/business-plan/` | 사업계획서 특화 프로젝트 상세페이지 (초안 제출 → 첨삭 → 1:1 리뷰) | `src/data/bizcare.js` 의 `PLAN` |
| `/bizcare/roadmap/` | 수료 후 창업 로드맵 | `src/data/bizcare.js` |
| `/bizcare/mentoring/` | 멘토링 (카톡 멘토링 · 1:1 온라인 멘토링 · 자주 묻는 질문) | `src/data/bizcare.js` |

## 디자인

- 구성: 짙은 첫 화면 → 흰색 구간과 옅은 회색 띠 구간을 번갈아 배치합니다. 카드는 테두리 · 그림자 없이 둥글게, 버튼은 살짝 둥근 네모입니다.
- 헤더: 두 줄입니다. 윗줄은 로고 · 지금 공간 · 다른 공간으로 가는 링크 · 로그인, 아랫줄은 메뉴와 (BizCare 만) 신청 버튼. `src/render/layout.js` 의 `siteHeader` 를 두 공간이 함께 씁니다.
- OZ BizLab 색: 짙은 면 `#1B212B`, 강조 `#2F5BFF`(파랑), 회색 띠 `#F2F4F6` — `src/styles/main.css` 맨 위 `:root` 에서 바꿉니다.
- OZ BizCare 색: 짙은 면 `#1B2B27`(딥 그린), 강조 `#D9481F`(코랄), 회색 띠 `#F3F4F1` — `src/styles/bizcare.css` 맨 위에서 바꿉니다. BizCare 페이지는 `<html data-site="bizcare">` 와 `<!--@head site="bizcare"-->`, `<!--@care-header-->` · `<!--@care-footer-->` 를 씁니다.
- 사업계획서 작성 공간: 흰 바탕에 파랑 `#2F5BFF` · 남색 `#13265C`, 한 줄 헤더를 씁니다 — `src/styles/plan.css`. `<html data-site="bizplan">` 와 `<!--@head site="bizplan"-->`, `<!--@bp-header-->` · `<!--@bp-footer-->` 를 씁니다. 메인의 예시 문구는 `src/data/plan.js` 의 `PLAN_EXAMPLES` · `PLAN_SAMPLE` 입니다.
- 폰트: Pretendard (npm 패키지로 함께 빌드)

## Firebase

설정값은 `src/lib/firebase-config.js` 에 있습니다. (프로젝트 `dohyeon-da2f1`)

### 레퍼런스 — Realtime Database

`sheetsData/sheetsData` 경로의 구글 시트 데이터를 읽습니다. 시트를 고치면 1분 안에 사이트에 반영됩니다.

쓰기는 규칙으로 모두 막혀 있습니다(`".write": false`). 시트의 Apps Script(`sendDataToFirebase`)만 Firebase 프로젝트 관리 계정의 토큰(`ScriptApp.getOAuthToken()`)으로 규칙과 관계없이 씁니다. 그래서 스크립트와 트리거는 관리 계정으로 실행해야 하고, `appsscript.json` 의 `oauthScopes` 에 `userinfo.email` 과 `firebase.database` 가 있어야 합니다. 빠지면 401 오류가 납니다.

전체 목록은 **승인된 회원만** 받을 수 있습니다. 데이터베이스 규칙이 승인된 회원에게만 읽기를 허용하고, 사이트는 서버 함수(`/api/references/`)가 로그인한 회원의 토큰으로 읽어 내려 줍니다. 페이지에는 상위 4곳과 개수만 들어 있습니다. (빌드할 때 `server/references.seed.js` 에서 가져옵니다.)

| 서비스 명 | 카테고리 | 링크 | 설명 (선택) |
| --- | --- | --- | --- |
| 혁신의숲 | 창업/스타트업, 투자 | https://www.innoforest.co.kr/ | 국내 스타트업의 … |

- 카테고리는 쉼표로 여러 개를 적을 수 있습니다. 시트의 `지원사업` 은 사이트에서 `정부지원사업` 으로 표시됩니다.
- `설명` 열을 추가하면 그 문구를 쓰고, 없으면 `server/references.seed.js` 에 있는 소개 문구를 씁니다.
- 연결이 안 될 때는 `server/references.seed.js` 의 기본 목록을 보여 줍니다. 이 파일은 서버와 빌드에서만 읽고, 브라우저로 가는 코드에서는 불러오지 않습니다.

### 서식 — Storage

Storage 의 `forms/` 폴더에 파일을 올리면 서식 페이지에 자동으로 나타납니다.

1. Firebase 콘솔 → Storage → `forms` 폴더를 만들고 `firebase/storage-seed/forms/` 안의 파일 6개를 올립니다.
2. Storage 규칙을 `firebase/storage.rules` 내용으로 바꿉니다. (콘솔의 규칙 탭에 붙여 넣거나 `firebase deploy --only storage`)

서식 파일은 **사이트 서버만** 읽을 수 있습니다. 방문자는 서버 함수를 거쳐서만 파일을 받습니다.

| 주소 | 누구에게 | 내용 |
| --- | --- | --- |
| `/api/forms/` | 누구나 | 서식 목록 (제목 · 분류 · 형식) |
| `/api/form-preview/?path=…` | 누구나 | PDF 첫 쪽 |
| `/api/form-file/?path=…` | 승인된 회원 | 원본 파일 (전체 미리보기 · 다운로드) |

서버는 **서버 전용 Firebase 계정**으로 로그인해 Storage 를 읽습니다.

1. Firebase 콘솔 → Authentication → 사용자 추가로 서버 전용 계정을 만듭니다. (긴 무작위 비밀번호. 이 계정으로는 사이트에 가입 정보를 만들지 않습니다.)
2. 그 계정의 이메일 · 비밀번호를 Vercel 환경변수 `FIREBASE_SERVICE_EMAIL`, `FIREBASE_SERVICE_PASSWORD` 에 넣고 다시 배포합니다.

### 회원 삭제

관리자 페이지의 **선택 삭제**는 로그인 계정, 회원 정보, 프로젝트 신청서(구글 시트의 줄 포함), 서식 요청을 모두 지웁니다. (`server/signup/delete-member.js`)
로그인 계정은 서비스 계정(`GOOGLE_SHEETS_KEY`)이 지우므로, 그 계정에 `firebaseauth.users.delete` 권한 하나만 담은 역할을 줘야 합니다.

### 슬랙 가입 알림 · 승인 버튼

회원가입이 들어오면 슬랙 채널(`server/slack.js` 의 `SIGNUP_CHANNEL`)에 알림이 올라가고, 알림의 **승인** 버튼으로 바로 승인합니다.

1. 슬랙 앱을 만들어 봇 권한 `chat:write` 를 주고, Interactivity 의 Request URL 을 `https://oz-bizlab.vercel.app/api/slack-actions/` 로 둡니다.
2. 앱을 워크스페이스에 설치하고 알림 채널에 초대합니다.
3. Vercel 환경변수 `SLACK_BOT_TOKEN`(Bot User OAuth Token), `SLACK_SIGNING_SECRET`(Signing Secret)을 넣고 다시 배포합니다.
4. 데이터베이스 규칙(`firebase/database.rules.example.json`)을 게시합니다. 서버 전용 계정에게 '회원 상태를 승인으로 바꾸기' 한 가지만 허용합니다.

환경변수가 없으면 알림을 보내지 않고, 가입은 그대로 진행됩니다. 승인 버튼은 그 채널에 있는 사람이면 누구나 누를 수 있습니다.

3. `firebase/storage.rules` 에 적힌 UID 를 그 계정의 UID 로 맞춰 게시합니다. (현재 서버 전용 계정: `9HaSwE0Koba95HElj4ALshctfQm2`)

환경변수가 없으면 서버는 로그인 없이 Storage 를 읽으므로, 규칙을 잠그기 전까지만 동작합니다.

파일 이름 규칙:

- `forms/nda.pdf`, `forms/nda.docx` 처럼 **이름이 같은 파일은 한 서식의 여러 형식**으로 묶입니다. PDF 가 있으면 미리보기가 됩니다.
- `forms/투자/투자계약서.hwp` 처럼 하위 폴더에 넣으면 **폴더 이름이 분류**가 됩니다.
- 제목·소개 문구는 `src/data/forms.catalog.js` 에 파일 이름(확장자 제외)과 같은 `id` 로 적습니다. 적지 않으면 파일 이름이 제목이 됩니다.

### 인사이트 — 노션 연결

`/insights/` 의 카드뉴스와 아티클은 노션 데이터베이스에서 읽어 옵니다. 노션에서 글을 쓰고 `공개` 를 체크하면 30초 ~ 1분 안에 사이트에 올라갑니다.

1. 노션에서 통합(Integration)을 만들고 시크릿을 Vercel 환경변수 `NOTION_TOKEN` 에 넣습니다.
2. 인사이트 데이터베이스를 만들고 `···` → 연결에서 그 통합을 추가합니다.
3. 데이터베이스 주소의 32자리 ID 를 Vercel 환경변수 `NOTION_DATABASE_ID` 에 넣고 다시 배포합니다.

워크스페이스에서 내부 연결(API 토큰)을 만들 권한이 없으면 OAuth 연결로 토큰을 받을 수 있습니다.

1. 노션에서 OAuth 연결을 만들고 리디렉션 URI 에 `https://<사이트 주소>/api/notion-callback/` 을 넣습니다.
2. 연결의 클라이언트 ID · 시크릿을 Vercel 환경변수 `NOTION_OAUTH_CLIENT_ID`, `NOTION_OAUTH_CLIENT_SECRET` 에 넣고 다시 배포합니다.
3. `https://<사이트 주소>/api/notion-connect/` 를 열어 노션에서 허용하고, 공유할 페이지로 인사이트 데이터베이스를 고릅니다.
4. 화면에 한 번 표시되는 토큰을 `NOTION_TOKEN` 에 넣습니다. (사이트에는 저장되지 않습니다)

데이터베이스 속성 (이름이 같아야 합니다):

| 속성 | 종류 | 내용 |
| --- | --- | --- |
| 제목 | 제목 | 글 제목 |
| 구분 | 선택 | `카드뉴스` 또는 `아티클` |
| 분류 | 선택 | 목록의 분류 탭 (예: 창업 준비, 투자) |
| 날짜 | 날짜 | 게시일. 최신순으로 정렬됩니다. |
| 소개 | 텍스트 | 목록에 보이는 한두 줄 |
| 공개 | 체크박스 | 체크한 글만 사이트에 보입니다. |
| 대표 이미지 | 파일 | 아티클 목록 · 본문 상단 그림 (선택) |

- **카드뉴스**: 페이지 본문에 넣은 그림이 위에서부터 순서대로 한 장씩이 됩니다. 첫 장이 표지입니다.
- **아티클**: 본문의 문단, 제목 1 ~ 3, 글머리 · 번호 목록, 인용, 콜아웃, 그림, 굵은 글씨, 링크를 옮겨 옵니다. 표 · 토글 · 임베드 같은 블록은 글자만 가져오거나 건너뜁니다.
- 노션의 그림 주소는 1시간 뒤 만료되어, 사이트는 `/api/insight-image/` 를 거쳐 그때그때 새 주소를 받습니다. 공개된 글의 그림만 내어 줍니다.
- 환경변수가 없으면 빈 목록으로 동작합니다. `src/data/insights.js` 에 직접 적은 글이 있으면 함께 보여 줍니다.

### 회원가입 · 로그인 — Authentication

이메일·비밀번호로 가입하고, 가입 정보(이름 · 가입 유형 · 캠프 · 기수)는 Realtime Database 의 `users/{uid}` 에 **승인 대기(`pending`)** 상태로 저장합니다.

처음 한 번 해야 하는 설정:

1. Firebase 콘솔 → Authentication → **시작하기** → 로그인 방법에서 **이메일/비밀번호** 사용 설정
2. Realtime Database → 규칙에 `firebase/database.rules.example.json` 의 `users` 부분을 반영
   - 맨 위에 `".read": true` 가 있으면 반드시 지우고, 공개할 경로(`sheetsData`)에만 읽기를 허용해야 합니다. 위쪽 규칙이 열려 있으면 회원 정보가 누구에게나 보입니다.
   - `sheetsData` 의 쓰기는 `false` 로 둡니다. 열어 두면 로그인하지 않은 사람도 목록을 바꿀 수 있습니다. (구글 시트 동기화는 관리 계정의 토큰으로 쓰므로 막히지 않습니다.)

동작 방식:

- 회원 정보 경로가 외부에서 읽히는 상태면 가입을 받지 않고 "회원 기능을 준비하고 있습니다" 안내를 띄웁니다. (이메일·이름 노출 방지)
- 가입 직후 상태는 `pending` 입니다. **승인**은 관리자가 `/admin/` 페이지에서 합니다. (콘솔에서 `users` → 해당 회원 → `status` 를 `approved` 로 바꿔도 됩니다.)
- 회원은 자기 정보를 읽을 수만 있고 고칠 수 없습니다. (스스로 승인 상태를 바꾸지 못하게 하기 위함)
- 선택 항목(가입 유형 · 캠프 · 기수)은 `src/data/membership.js` 에서 바꿉니다. 캠프·기수 범위를 바꾸면 규칙의 검증 조건도 함께 맞춰 주세요.
- 회원 등급에 따른 제한은 아래 "회원 · 비회원 이용 범위"를 참고하세요.

### 회원 · 비회원 이용 범위

**회원**은 관리자가 승인한 계정입니다. 로그인하지 않았거나, 로그인했지만 승인 대기 중인 계정은 비회원과 같은 제한을 받습니다. (승인 대기 계정에는 "로그인" 대신 "승인 대기" 안내가 보입니다.)

| 페이지 | 비회원 | 회원 |
| --- | --- | --- |
| 레퍼런스 | 상위 4곳만 표시, 나머지는 흐리게 가리고 로그인 안내 | 전체 목록 · 검색 · 카테고리 |
| 서식 상세 | PDF 첫 쪽만 미리보기. 첫 쪽을 지나 내려가면 뷰어 전체를 가리고 로그인 안내. 다운로드를 누르면 로그인 안내 창 | 전체 미리보기와 PDF · DOCX 다운로드 |
| 지원사업 공고 | 목록 대신 로그인 안내 | 전체 공고 |

그 밖의 페이지(메인, 로드맵, 준비서류, 서식 목록)는 누구나 볼 수 있습니다.

어디까지 실제로 막히는지:

- **지원사업 공고**: 서버가 막습니다. `/api/programs/` 는 로그인 토큰으로 승인 여부를 확인한 뒤에만 목록을 내려 줍니다. (`server/member.js`)
- **서식 미리보기**: 비회원 화면은 서버(`/api/form-preview/`)가 첫 쪽만 잘라 만든 PDF 를 보여 줍니다.
- **레퍼런스 목록**: 데이터베이스 규칙이 막습니다. `sheetsData` 는 승인된 회원만 읽을 수 있고, 페이지 코드에는 상위 4곳만 들어 있습니다.
- **서식 원본 파일**: Storage 규칙이 막습니다. 서버 전용 계정만 읽을 수 있고, `/api/form-file/` 은 승인된 회원에게만 파일을 내려 줍니다.
- 위 두 가지는 **Firebase 규칙을 `firebase/` 폴더의 내용으로 게시해야** 적용됩니다. 규칙이 공개 읽기로 남아 있으면 주소를 아는 사람은 여전히 직접 받을 수 있습니다.
- 이 저장소가 공개 상태라면 `server/references.seed.js` 와 `firebase/storage-seed/` 의 파일은 저장소에서 그대로 볼 수 있습니다.
- 비회원에게 보여 주는 레퍼런스 개수는 `src/render/references.js` 의 `GUEST_REFERENCE_LIMIT`, 미리보기 쪽수는 `api/form-preview.js` 의 `PREVIEW_PAGES` 에서 바꿉니다.

### 사업계획서 작성 툴 — `/bizplan/`

**지금은 관리자에게만 보입니다.** `src/data/plan.js` 의 `PLAN_ADMIN_ONLY` 가 `true` 인 동안 BizLab · BizCare 의 링크를 숨기고, 주소로 직접 들어오면 '준비 중' 안내만 보여 줍니다. 모두에게 열 때 `false` 로 바꿉니다. (화면만 가리는 것이라 페이지 소스에는 소개 문구가 들어 있습니다)

열었을 때: 메인(`/bizplan/`)은 누구나 보고, 작성(`/bizplan/write/`)은 승인된 회원(수강생 · 수료생)만 씁니다. 비회원에게는 로그인 안내, 승인 대기 회원에게는 대기 안내가 보입니다.

- 서버에 저장하려면 `firebase/database.rules.example.json` 의 `businessPlans` 규칙이 게시되어 있어야 합니다. (운영에는 게시됨) 규칙이 없으면 "이 브라우저에만 저장됨" 으로 동작합니다.
- 문서는 작성한 본인만 읽을 수 있습니다. 관리자도 읽을 수 없고, 회원을 삭제할 때 지우기만 합니다.
- 양식의 항목 · 질문 · 작성 요령은 `src/data/plan.js` 에 있습니다. 2026년 공식 양식을 옮긴 것이라, 새 공고가 나오면 항목이 바뀌었는지 확인해 고칩니다.
- 툴 안에서 AI 를 부르지 않습니다. 'AI 요청문 복사' 는 답변과 작성 요령을 묶은 글을 클립보드에 담기만 합니다.
- PDF 는 브라우저 인쇄로, Word 는 HTML 형식의 `.doc` 로 만듭니다. 제출용은 공고의 양식 파일에 옮겨 담아야 합니다.

### 관리자 페이지 — `/admin/`

사이트 메뉴와 회원 로그인에서 분리된 별도 페이지입니다. 사이트 어디에도 링크가 없고, 검색 엔진 수집에서도 제외됩니다.

- 관리자 계정으로 **따로 로그인**해야 열립니다. 회원 사이트의 로그인과는 별개의 세션이며, 탭을 닫으면 로그인이 풀립니다.
- 관리자 계정은 Firebase Authentication 에 만든 계정이고, 비밀번호는 코드에 들어 있지 않습니다. 비밀번호는 Firebase 콘솔 → Authentication → 해당 사용자 → 비밀번호 재설정에서 바꿉니다.
- 관리자 계정으로 사이트(`/login/`)에 로그인하면 승인된 회원과 같은 권한으로 모든 메뉴를 이용할 수 있습니다. (가입 정보 없이도 동작)
- 누가 관리자인지는 **데이터베이스 규칙에 적힌 사용자 UID** 로 정해집니다. (`firebase/database.rules.example.json` 의 `auth.uid === '…'`) 관리자 계정을 바꾸거나 추가하려면 규칙의 UID 를 고쳐 다시 게시합니다.
- 관리자가 아닌 계정으로 로그인하면 회원 목록이 내려오지 않고 바로 로그아웃됩니다. 접근 제한은 화면이 아니라 규칙이 합니다.
- 화면 구성: 왼쪽 메뉴(가입 대기 · 승인된 회원 · 전체 회원), 상단 바, 현황 띠, 회원 표. 좁은 화면에서는 메뉴가 서랍으로 열리고 표가 카드로 바뀝니다. 전용 스타일은 `src/styles/admin.css` 에 있습니다.
- 할 수 있는 일: 회원 목록 보기, 승인 · 승인 취소, 캠프 · 기수 · 유형 필터와 검색

### 정부지원사업 공고 — 예정

공공데이터포털의 두 API 를 서버에서 불러와 하나의 목록으로 합쳐 보여 줍니다.

| 출처 | API |
| --- | --- |
| 기업마당 (중소벤처기업부) | `apis.data.go.kr/1421000/bizinfo/pblancBsnsService` |
| K-Startup (창업진흥원) | `apis.data.go.kr/B552735/kisedKstartupService01/getAnnouncementInformation01` (모집 중인 공고만) |

- 인증키는 **브라우저에 전달되지 않습니다.** Vercel 함수 `api/programs.js` 가 환경변수 `DATA_GO_KR_SERVICE_KEY` 로 호출하고, 정리된 목록만 `/api/programs` 로 내려 줍니다.
- 인증키 설정: Vercel 프로젝트 → Settings → Environment Variables 에 `DATA_GO_KR_SERVICE_KEY` (Production · Preview). 바꾼 뒤에는 다시 배포해야 반영됩니다.
- 로컬에서 볼 때는 `.env.local` 에 `DATA_GO_KR_SERVICE_KEY=…` 를 넣고 `npm run dev` 를 실행합니다.
- 함수는 서울 리전(`icn1`)에서 실행합니다. 공공데이터포털이 해외 리전(기본값 `iad1`)에서의 연결을 받지 않기 때문입니다. (`vercel.json` 의 `regions`)
- 승인된 회원에게만 응답합니다. 회원 전용이라 CDN 에는 보관하지 않고, 함수 안에서 30분 동안 결과를 기억합니다. 한쪽 API 가 실패하면 나머지 공고만 보여 주고 안내 문구를 띄웁니다.
- 같은 공고가 두 곳에 모두 있으면 하나로 묶어 출처를 함께 표시합니다. 상태(접수중 · 마감임박 · 접수예정 · 상시·수시)는 신청 기간을 기준으로 브라우저에서 계산합니다.

## 구조

```
index.html, programs/, references/, forms/   페이지 (HTML)
src/data/      로드맵 · 준비서류 · 서식 카탈로그
src/lib/       회원(Firebase) 연결, 서버 함수 호출, 공고 필터 계산
server/        공고 API · 회원 확인 · Storage 읽기 · 레퍼런스 기본 목록 (서버 전용)
api/           Vercel 함수 (/api/programs, references, forms, form-file, form-preview)
src/render/    공통 머리글/바닥글과 카드 렌더링 (빌드 시 HTML 에 채워짐)
src/pages/     페이지별 동작
src/styles/    스타일
firebase/      Storage 규칙, 데이터베이스 규칙 예시, 업로드용 서식 파일
```

HTML 안의 `<!--@header-->` 같은 표시는 빌드할 때 `src/render/` 의 함수 결과로 바뀝니다. (`vite.config.js`)
