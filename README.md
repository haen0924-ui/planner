# 하루결

일정, 가계부, 습관·건강, 일기, 집중 시간을 한 앱에서 관리합니다. 첫 실행에는 실제 기록이 0건이며, 로컬 사용에는 앱 계정이 필요 없습니다.

## 시작하기

PC에서 압축을 풀고 이 프로젝트 폴더에서 아래 명령을 실행한 뒤 브라우저에서 http://localhost:8080/ 을 엽니다.

```bash
python3 -m http.server 8080 --directory dist
```

앱은 별도 설치나 빌드 없이 실행됩니다. PWA 설치와 오프라인 기능에는 HTTPS 또는 localhost가 필요합니다. 포트와 사이트 주소가 달라지면 브라우저가 별도 저장 공간으로 관리합니다. 다른 주소로 옮길 때는 먼저 **설정 → 전체 JSON 백업**을 내려받고 새 주소에서 가져오세요.

## 사용 순서

| 할 일 | 앱에서 하는 방법 |
|---|---|
| 처음 기록하기 | 홈 또는 상단의 **빠른 기록**에서 유형을 고릅니다. 플래너에서 날짜를 골랐다면 입력창에 바로 반영됩니다. |
| 목표와 일정 연결 | 연간·월간·주간·일간 목표에서 **세부 목표**나 **기존 계획 연결**을 선택합니다. 일정·할 일 편집에서도 상위 목표를 고를 수 있습니다. |
| 할 일 다음 날 이동 | 미완료 할 일의 상세에서 **다음 날로 이동**을 누릅니다. 지난 미완료 할 일을 한 번에 가져오거나, 개별 할 일에 자동 이동을 설정할 수도 있습니다. |
| 가계부 | 수입·지출·이체를 추가하고 달력에서 날짜를 골라 수정합니다. 월 전체 예산과 카테고리 예산은 따로 설정할 수 있습니다. 예산과 수입·지출 합계에서 이체를 제외합니다. |
| 습관·복약 | 습관을 만들고 반복 요일을 선택합니다. 복약을 습관으로 등록하면 플래너의 식사·복약에도 표시됩니다. 알림은 앱이 열려 있는 동안 시각이 맞으면 작동합니다. |
| 기록과 사진 | 기록 메뉴의 유형을 고릅니다. 일기의 기분·날씨를 선택하고 사진은 기록당 최대 3장을 첨부합니다. |
| 집중 시간 | 생활 도구에서 타이머와 연결할 할 일을 고르고 시작합니다. **종료하고 기록**을 누르면 해당 할 일 상세에 시간이 누적됩니다. 정해진 시간이 끝나면 앱이 실행되어 있을 때 자동 처리합니다. |
| 홈 화면 설치 | Safari의 공유 메뉴에서 **홈 화면에 추가**를 선택합니다. Chrome·Edge에서는 브라우저의 설치 메뉴를 사용합니다. |
| 백업·복원 | 설정에서 **전체 JSON 백업**으로 기록과 사진, 표시 설정을 저장합니다. 복원은 미리보기 후 병합합니다. |

## 기존 기록을 가져오는 방법

1. [My Planner](https://merry-sopapillas-a0168b.netlify.app/)에서 **데이터 내보내기**를 누릅니다. 복사된 코드를 하루결 설정의 **기존 데이터 가져오기 · 복원 → My Planner 복사 코드**에 붙여넣습니다.
2. [나의 연동 플래너](https://curious-jalebi-d71380.netlify.app/)와 [나의 가계부](https://cute-torrone-2825a2.netlify.app/)에서는 각각 **백업 내보내기**를 눌러 JSON을 다운로드합니다. 연동 플래너를 먼저 가져오면 가계부 내역에 연결된 일정의 이름을 바로 확인할 수 있습니다.
3. 각 파일의 **미리보기**에서 기록 수, 이미 있는 기록, 형식이 읽히지 않은 기록을 확인한 뒤 **가져오기**를 누릅니다. 서로 다른 앱에서 날짜·유형·금액·제목이 같고 기입된 분류·수단이 일치하는 거래는 유사 거래로 표시합니다. 실제로 별개의 거래라면 미리보기에서 **유사 거래는 건너뛰기**를 해제하세요.
4. 현재 앱의 기록과 사진은 유지되며, 같은 백업의 같은 ID는 건너뜁니다. 삭제된 기록을 포함한 원본 시점 전체 복원은 기록이 없는 브라우저 프로필에서 검증하세요. Google 연결 설정과 비밀번호, 임시 입력, 실행 중인 타이머는 JSON에 포함되지 않습니다.

보내기 전에 이전 앱이 로그인 상태라면 원래 앱에서 동기화가 완료되어 해당 기기에 기록이 보이는지 확인하세요. 내보낸 파일은 개인용 기록과 사진을 담으므로 보관 위치를 직접 관리하세요.

## Netlify와 Vercel 배포

- **Netlify** 수동 배포는 압축 해제 후 `dist/` 폴더를 업로드합니다. Git 연동 시 빌드 명령을 비우고 게시 폴더를 `dist`로 지정합니다. `netlify.toml`과 `dist/_headers`에 보안 헤더를 포함했습니다.
- **Vercel**은 프로젝트 루트를 가져와 Framework Preset을 **Other**, Output Directory를 **dist**로 선택합니다. 별도 빌드 없이 제공한 `vercel.json` 설정을 사용합니다.
- 새 호스트 주소로 배포할 때 `dist/index.html`의 `og:image`를 그 호스트의 `/assets/share.png` 절대 HTTPS URL로 변경하세요. 카카오톡 미리보기는 공유 미리보기 수집기가 접근 가능한 배포에서 이미지가 표시됩니다. 앱 아이콘·파비콘·공유 이미지는 `dist/assets/`에 있습니다.
- 앱을 업데이트할 때 사이트 주소와 IndexedDB 이름을 유지하고, `dist/sw.js`의 캐시 이름 끝 버전을 올립니다. 새 코드만 바뀌고 기록 저장소는 유지됩니다. 앱의 모든 창을 닫았다 열면 대기 중인 서비스 워커가 갱신됩니다.

## 선택 사항 · Supabase와 Google 연결

배포본의 Google 로그인, Google Calendar 가져오기 및 자동 동기화는 기본적으로 연결 대기 상태입니다. 로컬에서 기록하기 위해 아래 설정을 할 필요는 없습니다.

1. 신규 Supabase 프로젝트의 SQL Editor에서 [supabase/schema.sql](supabase/schema.sql)을 실행합니다. 개인 앱을 분리할 새 프로젝트 또는 새 테이블을 사용합니다.
2. Google Cloud Console에서 Google Calendar API를 사용 설정하고 웹 애플리케이션 OAuth 클라이언트를 만듭니다. OAuth 동의 화면을 테스트 모드로 사용한다면 본인 Google 계정을 테스트 사용자로 추가합니다. Google의 승인된 리디렉션 URI에는 Supabase Google 제공자 설정 화면에 표시된 콜백 주소를 입력합니다.
3. Supabase의 **Authentication → Sign In / Providers → Google**을 활성화하고 Google 클라이언트 ID와 비밀값을 Supabase에만 저장합니다. Supabase **URL Configuration**의 Site URL은 새 앱의 주소로 지정하고 Redirect URLs에 **앱 주소/?hg_oauth=1**을 허용합니다. 로컬 검증 시 `http://localhost:8080/?hg_oauth=1`도 추가할 수 있습니다.
4. `dist/cloud-config.js`의 `supabaseUrl` 및 `publishableKey`에 프로젝트 URL과 공개용 키를 입력합니다. Admin/Service Role 키와 Google Client Secret은 JS에 넣지 마세요. Supabase 커스텀 도메인을 쓰는 경우 호스팅 설정의 `connect-src`에 해당 HTTPS 도메인도 허용합니다.
5. 재배포하고 **설정 → Google로 로그인**을 사용합니다. 로그인 전 기기의 기록을 올리려면 **이 기기 데이터 가져오기**를 미리보기한 뒤 실행합니다. 동일 계정으로 다른 기기에서 로그인한 다음 **지금 동기화**로 검증합니다. 클라우드의 각 행은 계정 소유자만 읽을 수 있도록 RLS를 설계했습니다.
6. **Google 캘린더 가져오기**를 누르면 현재 로그인한 계정에 대해 별도 읽기 권한을 요청합니다. 기본 캘린더의 최근 90일~앞으로 약 1년 일정 스냅샷을 한 방향으로 가져옵니다. 기본 캘린더에서 수정 후 다시 가져오면 다음 화면에 반영됩니다.

공식 설정 문서

- [Supabase Google 로그인](https://supabase.com/docs/guides/auth/social-login/auth-google)
- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Google Calendar Events API](https://developers.google.com/workspace/calendar/api/v3/reference/events/list?hl=ko)

## 프로젝트 파일

| 위치 | 역할 |
|---|---|
| `dist/` | 배포 가능한 PWA 전체 |
| `dist/core.js` | 달력 경계, 반복, 합계, 검색 내보내기, 타이머 계산 |
| `dist/migrate.js` | 세 기존 앱과 하루결 백업을 읽고 중복을 확인 |
| `dist/store.js` | IndexedDB 계정별 저장과 탭 간 변경사항 병합 |
| `dist/cloud.js` | 선택적 OAuth, Google 일정 읽기, 원격 버전 동기화 |
| `supabase/schema.sql` | 계정 분리 RLS와 기록 버전 검사·재시도용 RPC |
| `tests/core.test.js` | 날짜, 반복, 가계부, 타이머, 기존 형식 변환, CSV 검사 |
| `harugyeol-report.md` | 분석·화면 설계·검증 내역 |

Node.js에서 `node --test`를 실행하면 계산·이전 테스트를 반복할 수 있습니다.
