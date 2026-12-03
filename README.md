# 점진적 과부하 가이드

웹프로그래밍 개인프로젝트 · 22101908 여호관

운동 기록을 넣으면 한 번에 들 수 있는 최대 무게(1RM)를 계산하고, 지난 기록과 비교해
다음에 도전할 무게와 주차별 훈련 계획을 알려 주는 웹 서비스입니다.

## 주소

| 구분 | 주소 |
|---|---|
| 저장소 | https://github.com/yee308780/webprogramming |
| GitHub Pages | https://yee308780.github.io/webprogramming/ |
| 서버 (Render) | https://progressive-overload-10f5.onrender.com |

GitHub Pages 는 정적 파일만 내보내므로 화면을 담당하고, 로그인과 기록 저장은
Render 에 올린 Node.js 서버가 처리합니다. Pages 에서 연 화면은 `js/api.js` 의
`RENDER_URL` 로 서버를 찾습니다.

## 배포

**GitHub Pages** — Settings → Pages → Source: Branch `main`, `/docs`

화면 파일은 `docs/` 안에만 둔다. `server.js` 와 `data/` 는 그 밖에 있어서
Pages 에도 올라가지 않고, 서버에서도 주소로 열 수 없다.

**Render** — New + → Web Service → 이 저장소 연결

| 항목 | 값 |
|---|---|
| Language | Node |
| Branch | main |
| Build Command | `npm install` |
| Start Command | `node server.js` |
| Instance Type | Free |

Advanced → Add Environment Variable 에서 `SECRET` 에 아무도 모르는 긴 문자열을
넣습니다. 넣지 않으면 서버가 켜질 때마다 임시 비밀값을 만들어 쓰므로, 서버가
다시 켜지면 로그인이 풀립니다.

배포한 주소를 받으면 `js/api.js` 의 `RENDER_URL` 을 그 주소로 바꿉니다.

무료 플랜은 15분 동안 요청이 없으면 서버가 잠들고, 다시 깨어날 때 저장 공간이
초기화됩니다. 그래서 새로 저장한 기록은 사라지고 `data/` 의 기본 데이터로
돌아갑니다.

## 기본 계정

서버가 처음 뜰 때부터 아래 두 계정과 기본 운동 기록 13건이 들어 있습니다.

| 아이디 | 비밀번호 | 역할 | 볼 수 있는 것 |
|---|---|---|---|
| `test` | `test1234` | 일반 사용자 | 자기 기록 10건 |
| `admin` | `admin1234` | 관리자 | 전체 사용자와 기록 |

비밀번호는 `data/users.json` 에 그대로 두지 않고, 임의의 소금(salt)과 함께
`scrypt` 로 변환한 값만 저장합니다.

## 실행 방법

```
npm install
npm start
```

브라우저에서 `http://localhost:3000` 으로 접속합니다.

## 화면 구성

| 파일 | 화면 | 하는 일 |
|---|---|---|
| `docs/index.html` | 홈 | 배너와 점진적 과부하 설명 |
| `docs/login.html` | 로그인 | 아이디·비밀번호 확인 |
| `docs/main.html` | 측정 | 1RM 계산, 기록 저장·삭제, 비교, 추이 그래프 |
| `docs/program.html` | 계획 | 운동별 주차 훈련 계획표 |
| `docs/support.html` | 보조 | 3대 합계와 목표 도달 시점 |
| `docs/admin.html` | 관리 | 전체 사용자와 기록 (관리자 전용) |
| `docs/404.html` | 없는 쪽 | 잘못된 주소 안내 |

## 모듈 구성

**서버 — `server.js`**

Express 로 정적 파일을 내보내고 아래 API 를 제공합니다.

| 메서드 | 경로 | 하는 일 |
|---|---|---|
| POST | `/api/login` | 로그인하고 토큰을 발급 |
| GET | `/api/me` | 토큰이 아직 쓸 수 있는지 확인 |
| GET | `/api/records` | 내 기록 목록 (`?lift=` 로 종목 선택) |
| POST | `/api/records` | 기록 추가 |
| DELETE | `/api/records/:id` | 기록 하나 삭제 |
| DELETE | `/api/records` | 그 종목의 내 기록 전체 삭제 |
| GET | `/api/admin/records` | 전체 사용자와 기록 (관리자만) |

1RM 은 화면이 보낸 값을 쓰지 않고 서버가 무게·횟수로 다시 계산한다.
날짜는 `YYYY-MM-DD` 형식만 받고, 무게와 횟수는 숫자인지 먼저 확인한다.

**화면 스크립트 — `docs/js/`**

| 파일 | 하는 일 |
|---|---|
| `api.js` | 서버 주소 결정, 로그인 상태 보관, `fetch` 호출 |
| `common.js` | 메뉴, 현재 위치 표시, 로그인 정보 표시 |
| `toast.js` | 화면 아래 알림 |
| `login.js` | 로그인 화면 |
| `index.js` | 홈 배너 |
| `main.js` | 1RM 계산, 기록, 비교, 캔버스 그래프 |
| `program.js` | 주차별 훈련 계획 |
| `support.js` | 3대 합계와 목표 예측 |
| `admin.js` | 관리자 화면 |

## 데이터 처리와 저장

기록 하나는 다음과 같은 객체입니다.

```json
{ "id": 1, "userId": "test", "lift": "squat",
  "date": "2026-11-10", "weight": 80, "reps": 5, "rm": 91.1 }
```

- 서버가 시작할 때 `data/users.json` 과 `data/records.json` 을 읽어 메모리에 올립니다.
- 기록이 바뀌면 메모리를 고치고 같은 파일에 다시 씁니다.
- 로그인하면 서버가 서명한 토큰을 발급하고, 브라우저는 이를 `localStorage` 에 둡니다.
  이후 모든 요청은 `Authorization` 헤더에 토큰을 실어 보냅니다.
- 토큰은 서버만 아는 비밀값으로 서명하므로, 내용을 고쳐 보내면 걸러집니다.
- 사용자는 자기 기록만 읽고 지울 수 있고, 전체 조회는 관리자 역할일 때만 됩니다.

## AI 활용 내역

과제에서 AI 사용이 허용되어 Claude 를 사용했다. 커밋 메시지에도 공동 작성자로 남아 있다.
아래는 요약이고, 입력한 내용 전체와 확인 절차는 완료보고서에 정리했다.

| 구분 | 내용 |
| --- | --- |
| 직접 수행 | 주제 선정, 요구사항 정의, 구현 범위 제한, 화면 검토와 수정 지시, 기능 축소 결정, 오류 발견, 배포 실행 |
| AI 수행 | HTML·CSS·JavaScript 와 `server.js` 작성, 강의 범위 대조, 계산 검산, 동작 시험, 보고서 초안 |

직접 눌러 보며 찾은 문제가 구현에 반영되었다. 계획 화면에서 설정을 바꾸면 표가 바로
다시 그려지는데 [계획 만들기] 를 눌러도 화면이 그대로여서 동작하지 않는 것처럼 보였다.
이를 지적해 버튼을 누르면 안내 문구가 나오도록 고쳤고, 측정 화면도 [계산하기] 를
눌렀을 때만 결과가 바뀌도록 바꾸었다.

제출 전 점검에서 찾아 고친 것으로는 주소를 바꾸면 막아 둔 파일이 열리던 문제,
추정 1RM 을 화면이 보낸 대로 저장하던 문제, 기록을 저장하면 판정이 항상 '정체' 가 되던
문제 등이 있다.

## 1RM 계산

널리 알려진 추정 공식 일곱 가지 중 사칙연산만으로 계산되는 네 가지(Epley, Brzycki,
O'Conner, Lander)의 평균을 씁니다. 일곱 개를 모두 평균 낸 값과 비교해도 차이는
최대 1.52%(2.3kg)로, 훈련 중량을 2.5kg 단위로 반올림하면 결과가 같습니다.
반복이 1회일 때는 공식을 거치지 않고 입력한 무게를 그대로 씁니다.
