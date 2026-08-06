# Olive Tracker

Olive Tracker는 Olive Flexible Pay 알림 메일을 읽어 정규화된 거래를 Google Sheets에 저장하고, 설치된 iPhone 앱으로 결제 알림을 전달하는 1인용 PWA입니다. 운영 앱 주소는 <https://olive-tracker.pages.dev/>입니다.

## 아키텍처

```text
Gmail (vpass.ne.jp)
   |  1분 GAS 트리거, 시간 커서 검색
   v
Google Apps Script + Google Sheets
   |  GAS_TOKEN
   v
Cloudflare Pages Functions (/api/*)
   |-- APP_TOKEN 인증
   |-- GAS 프록시(GAS URL 비공개)
   |-- Workers KV 푸시 구독 저장
   `-- VAPID Web Push 발신
   |
   v
Cloudflare Pages의 React PWA
   |
   v
Apple Push Service -> iOS 홈 화면 PWA
```

Google Apps Script만 Gmail을 읽고 Sheets에 기록합니다. 브라우저는 동일 오리진의 `/api/*` 경로만 호출합니다. Pages Functions가 요청을 인증하고 GAS 조회를 프록시하며 Web Push 알림을 발송합니다. 브라우저 알림 폴링은 제거되었고, GAS의 Gmail 확인은 1분마다 계속 실행됩니다.

## 저장소 구조

```text
api/                    Google Apps Script 소스와 매니페스트
client/src/             React PWA와 커스텀 서비스 워커
client/functions/       Cloudflare Pages Functions
client/public/          PWA 매니페스트와 아이콘
.github/workflows/      clasp 기반 GAS 배포
```

GitHub의 `api/`가 정본입니다. 다음 `clasp push`가 덮어쓰므로 Apps Script 편집기에서 운영 코드를 직접 수정하지 마십시오.

## 요구 사항

- Node.js 20과 npm
- Apps Script 프로젝트 및 스프레드시트에 접근 가능한 Google 계정
- 해당 Google 계정의 `clasp` 인증
- 이 저장소와 연결된 Cloudflare Pages 프로젝트
- `OLIVE_KV`로 바인딩된 Workers KV 네임스페이스
- 푸시 알림을 위해 PWA가 홈 화면에 설치된 iPhone

대상 배포는 사용자 1명과 기기 1~2대이며 서비스 무료 한도 안에서 운영됩니다.

## 설정

### Cloudflare Pages 빌드 변수

| 이름 | 용도 | 형식 |
|---|---|---|
| `VITE_VAPID_PUBLIC_KEY` | 브라우저 푸시 구독 | Base64url P-256 공개키. 공개되어도 무방 |

`VITE_API_BASE_URL`이나 `VITE_APP_TOKEN`은 만들지 마십시오. 모든 `VITE_*` 값은 클라이언트 번들에 포함되므로 시크릿이 아닙니다.

### Cloudflare Pages 런타임 시크릿

| 이름 | 용도 | 형식 |
|---|---|---|
| `APP_TOKEN` | 사용자가 입력하는 앱 비밀번호/접속 토큰 | 이 비공개 앱에 사용할 강력한 값 |
| `GAS_BASE_URL` | 배포된 GAS 웹앱 엔드포인트 | `https://script.google.com/macros/s/<deployment-id>/exec` |
| `GAS_TOKEN` | Pages Functions에서 GAS로 인증 | 다른 토큰과 구별되는 난수 시크릿 |
| `VAPID_PUBLIC_KEY` | Web Push 발신 공개키 | `VITE_VAPID_PUBLIC_KEY`와 같은 공개키 |
| `VAPID_PRIVATE_KEY` | Web Push 서명키 | 공개키와 짝인 Base64url 개인키 |
| `VAPID_SUBJECT` | VAPID 연락처 | `mailto:you@example.com` |
| `PUSH_SEND_TOKEN` | GAS에서 푸시 엔드포인트로 인증 | `APP_TOKEN`과 다른 난수 시크릿 |

### Cloudflare 바인딩

| 종류 | 변수 | 용도 |
|---|---|---|
| Workers KV | `OLIVE_KV` | `sub:*` 키로 구독 저장 |

프로덕션 환경에 변수, 시크릿, KV 바인딩을 설정합니다. 빌드 변수를 변경하면 Pages를 다시 배포해야 합니다.

### Google Apps Script 속성

**프로젝트 설정 -> 스크립트 속성**에서 다음을 설정합니다.

| 키 | 용도 | 값 |
|---|---|---|
| `GAS_TOKEN` | GAS 조회 검증 | Cloudflare 시크릿과 같은 값 |
| `PUSH_ENDPOINT` | 신규 거래 알림 수신 | `https://olive-tracker.pages.dev/api/push/send` |
| `PUSH_SEND_TOKEN` | 푸시 발신 인증 | Cloudflare 시크릿과 같은 값 |
| `last_sync_epoch` | 성공한 동기화 커서 | 자동 관리되므로 일반적으로 수정 금지 |

### GitHub Actions 시크릿

| 이름 | 용도 | 값 |
|---|---|---|
| `CLASP_CREDENTIALS` | GAS 배포 워크플로 인증 | `clasp login` 후 `~/.clasprc.json` 파일의 전체 JSON 내용 |

`.clasprc.json`, VAPID 개인키, 런타임 토큰을 커밋하지 마십시오.

## 최초 설정

### 1. 클라이언트 설치와 빌드

```bash
git clone https://github.com/znak99/olive-tracker.git
cd olive-tracker/client
npm ci
npm run build
```

UI 개발에는 `npm run dev`를 사용합니다. Vite만으로는 Pages Functions를 에뮬레이션하지 않으므로 실제 `/api/*` 호출에는 Cloudflare Pages 런타임이나 배포된 사이트가 필요합니다.

### 2. VAPID 키 생성

```bash
cd client
node generate-vapid-keys.cjs
```

공개키는 `VITE_VAPID_PUBLIC_KEY`와 `VAPID_PUBLIC_KEY`에 모두 등록하고, 개인키는 `VAPID_PRIVATE_KEY`에만 등록합니다. 키 쌍을 교체하면 기존 구독이 무효화되므로 이후 각 기기에서 다시 구독해야 합니다.

### 3. Cloudflare Pages 설정

GitHub 저장소를 연결하고 다음 빌드 설정을 사용합니다.

| 설정 | 값 |
|---|---|
| 프로덕션 브랜치 | `main` |
| 루트 디렉터리 | `client` |
| 빌드 명령 | `npm run build` |
| 빌드 출력 디렉터리 | `dist` |

위의 런타임 시크릿과 빌드 변수를 만들고 KV 네임스페이스를 생성한 뒤 `OLIVE_KV`로 바인딩합니다. 해당 네임스페이스에 `sub:*` 키가 생기면 푸시 구독이 정상입니다.

### 4. clasp로 Google Apps Script 연결

Node.js를 먼저 설치한 뒤 대화형 인증을 수행합니다.

```bash
cd api
npx @google/clasp login
```

CI를 활성화하기 전 한 번만 드리프트를 검사합니다.

```bash
npx @google/clasp pull
git status
git diff
```

내용 차이가 없을 때만 진행합니다. 이후에는 GitHub가 정본입니다. 수동 소스 업로드가 필요할 때의 명령은 다음과 같습니다.

```bash
cd api
npx @google/clasp push --force
```

일반적인 GAS 소스 업로드는 `api/**`를 변경한 커밋이 `main`에 들어올 때 GitHub Actions가 수행합니다.

### 5. GAS 웹앱 배포 갱신

`clasp push`는 소스 파일을 갱신하지만 기존 웹앱의 새 버전을 게시하지 않습니다. Apps Script에서 다음을 수행합니다.

1. **배포 -> 배포 관리**를 엽니다.
2. 기존 웹앱 배포를 수정합니다.
3. **새 버전**을 선택하고 배포합니다.
4. 기존 배포 ID와 `/exec` URL을 유지합니다.
5. 해당 URL을 Cloudflare의 `GAS_BASE_URL`로 등록합니다.

`clasp deploy`는 별도 배포를 만들어 `GAS_BASE_URL` 변경이 필요할 수 있으므로 일상적으로 실행하지 마십시오.

### 6. GAS 권한 승인과 트리거 생성

Apps Script 편집기에서 `setupTrigger()`를 한 번 실행하고 Gmail, Sheets, 외부 요청 접근을 승인합니다. 프로젝트 트리거가 다음 두 개뿐인지 확인합니다.

- `autoSync`: 1분마다
- `dailyMaintenance`: 매일 JST 오전 4시경

그다음 `runAllTests()`를 실행해 모든 테스트가 통과하는지 확인합니다.

## API

PWA는 다음 동일 오리진 경로를 사용합니다.

| 메서드 | 경로 | 인증 | 용도 |
|---|---|---|---|
| `GET` | `/api/summary` | `X-Olive-Token` | 이번 달 요약 |
| `GET` | `/api/transactions?month=yyyyMM` | `X-Olive-Token` | 특정 월 거래 |
| `GET` | `/api/monthly` | `X-Olive-Token` | 월별 합계 |
| `POST` | `/api/push/subscribe` | `X-Olive-Token` | 푸시 구독 저장 |
| `POST` | `/api/push/unsubscribe` | `X-Olive-Token` | 푸시 구독 삭제 |
| `POST` | `/api/push/send` | `X-Olive-Push-Token` | GAS의 알림 발송 |

GAS 웹앱도 `GAS_TOKEN`을 검증하며 토큰 없이 직접 호출하면 인증 실패 응답을 반환합니다.

## 개발 검증

```bash
cd client
npm run build
```

GAS 변경을 배포한 뒤 Apps Script 편집기에서 `runAllTests()`를 실행합니다. 셸 기록에 시크릿을 남기지 않고 다음처럼 운영 API를 확인할 수 있습니다.

```bash
read -rsp 'APP_TOKEN: ' OLIVE_APP_TOKEN
echo
curl -i -H "X-Olive-Token: $OLIVE_APP_TOKEN" \
  https://olive-tracker.pages.dev/api/summary
unset OLIVE_APP_TOKEN
```

`X-Olive-Token`이 없는 요청은 HTTP 401이어야 합니다.

## 배포

1. Phase 또는 컴포넌트에 맞는 접두사로 변경을 커밋합니다.
2. `main`에 푸시합니다.
3. Cloudflare Pages가 클라이언트와 Functions 변경을 자동 빌드·배포합니다.
4. `api/**`가 변경되면 **Deploy GAS** GitHub Action이 `clasp push --force`를 실행합니다.
5. GAS 웹 API 소스가 변경되면 위 절차대로 기존 웹앱 배포를 새 버전으로 갱신합니다.
6. 공개 엔드포인트를 확인한 다음 설치된 PWA에서 영향받은 기능을 테스트합니다.

## iPhone 설치와 푸시 알림

iOS 푸시는 홈 화면에 설치한 PWA가 반드시 필요합니다. 일반 Safari 또는 Chrome 탭은 이를 대신할 수 없습니다.

1. Safari에서 <https://olive-tracker.pages.dev/>를 엽니다.
2. **공유 -> 홈 화면에 추가**를 선택합니다.
3. 홈 화면 아이콘으로 Olive Tracker를 실행합니다.
4. `APP_TOKEN` 값을 접속 비밀번호로 입력합니다. 이 값은 해당 앱의 로컬 저장소에 보관됩니다.
5. **알림 켜기**를 누르고 iOS 권한 팝업을 허용합니다.
6. `OLIVE_KV`에 `sub:*` 키가 생성됐는지 확인합니다.

권한 요청은 반드시 버튼 탭에서 시작되어야 합니다. 일반 브라우저 탭으로 열면 설치 안내가 표시됩니다. 변경된 아이콘이 캐시에 남아 있으면 홈 화면 앱을 삭제한 뒤 다시 추가하십시오.

## 운영 및 문제 해결

- **GAS 실행:** Apps Script의 실행 페이지에서 트리거 결과와 권한 오류를 확인합니다.
- **애플리케이션 로그:** 스프레드시트 `log` 시트에 SEARCH, PARSE, WRITE, PUSH_SENT, ERROR, 완료 이벤트가 기록됩니다.
- **푸시 미수신:** 홈 화면 앱의 알림 권한, KV의 `sub:*` 키, GAS `PUSH_ENDPOINT`, 양쪽 `PUSH_SEND_TOKEN` 일치 여부를 확인합니다.
- **API 401:** 현재 `APP_TOKEN`을 다시 입력합니다. 거부된 토큰은 로컬 저장소에서 자동 삭제됩니다.
- **GAS 404 또는 과거 응답:** 기존 웹앱 배포를 새 버전으로 갱신하고 `GAS_BASE_URL`을 확인합니다.
- **VAPID 교체:** VAPID 변수 3개를 모두 갱신하고 Pages를 다시 배포한 뒤 모든 기기에서 재구독합니다.

`APP_TOKEN`, `GAS_TOKEN`, `PUSH_SEND_TOKEN`은 반드시 서로 다른 값으로 유지하십시오. GAS 웹앱은 네트워크상 익명 접근을 허용하지만, 애플리케이션 토큰 검증과 Pages 게이트웨이가 인증되지 않은 데이터 조회를 차단합니다.
