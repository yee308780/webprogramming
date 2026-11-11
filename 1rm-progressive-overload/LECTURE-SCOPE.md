# 강의자료 범위 대조표

노션 `3-2 / 웹프로그래밍 / 개인프로젝트` 의 강의자료 PDF를 직접 내려받아
본문에서 실제로 등장하는 문법·API를 확인한 결과입니다. (조사일 2026-11-11)

이 프로젝트의 코드는 **아래 "사용 가능" 목록 안에서만** 작성합니다.

---

## 1. 강의 구성 (현재 노션 기준)

| 번호 | 제목 | 조사 |
|---|---|---|
| 01 | 자바스크립트 시작하기 | 미추출 (개요) |
| 02 | 변수와 자료형 | ✅ |
| 03 | 연산자와 제어문 | ✅ |
| 04 | 함수와 스코프 | 미추출 |
| 05 | DOM의 기초 | ✅ 전문 |
| 06 | 이벤트와 이벤트처리기 | ✅ |
| 07 | DOM 활용하기 | ✅ |
| 08 | 내장 객체 | ✅ |
| 09 | 자바스크립트 객체 만들기 | ✅ |
| 10 | 문자열과 배열 | ✅ |
| 11 | 배열과 객체 | ✅ |
| 13 | 비동기 프로그래밍 | ✅ |
| 14 | 캔버스 | ✅ |
| 17 | 웹 API 활용하기 | ✅ |
| 18 | 공개 API 활용하기 | 미추출 |
| — | 웹서버 구현 및 배포 | 미추출 |

> 11/11 확인: 13·14·17·18·웹서버 자료가 새로 추가되었습니다.
> 기존 `12-HTTP 통신.pdf` 자리는 `웹서버 구현 및 배포.pdf` 로 교체되었습니다.

---

## 2. 사용 가능 — 강의에서 확인됨

### 문법 (02 · 03 · 04)
`const` `let` · 숫자/문자/불리언 자료형 · 자동 형 변환
`Number()` `parseInt()` `parseFloat()` · 산술·비교·논리 연산자
`if` `else` `switch` `for` `while` · 함수 선언 · **화살표 함수 `() => {}`**
**템플릿 리터럴 `` `${}` ``**

### DOM 접근 (05)
`querySelector()` `querySelectorAll()`
`getElementById()` `getElementsByClassName()` `getElementsByTagName()`
`innerText` `innerHTML` `textContent` · `요소.src`
`요소.style.속성명` (카멜표기 — `backgroundColor`, `fontSize` 등)
`classList.add()` `.remove()` `.contains()` `.toggle()`

### 폼 (05)
`요소.value` · `document.forms` · `.elements`
`select.options` · `.selectedIndex`
라디오·체크박스 `checked` · `querySelector("input[name='x']:checked")`

### 이벤트 (06)
`요소.onclick = 함수` · `addEventListener(이벤트, 함수)`
`event.target` `event.currentTarget` · `event.key` · 이벤트 전파
`NodeList.forEach()`

### DOM 조작 (07)
`createElement()` `createTextNode()` `appendChild()` `removeChild()`
`parentNode` · `event.preventDefault()`
`innerHTML` 에 템플릿 리터럴로 여러 줄 삽입

### 내장 객체 (08)
`Date` 객체와 메서드 · **`setInterval()`**
`Math.PI` `Math.round()` `Math.ceil()` `Math.floor()` `Math.random()`
`숫자.toFixed(자릿수)`

### 문자열·배열 (10 · 11)
`.push()` `.join()` `.trim()` `.split()` `.length`
`.indexOf()` `.slice()` `.splice()` `.includes()` `.forEach()`
**정규표현식과 `.test()`**

### 추가 범위 (13 · 14 · 17)
- **13 비동기** — 비동기 처리
- **14 캔버스** — `<canvas>` 태그, `getContext()`, 도형·선·텍스트 그리기
- **17 웹 API** — `localStorage` `sessionStorage`,
  `setItem()` `getItem()`, `JSON.stringify()` `JSON.parse()`

---

## 3. 사용 금지 — 강의에 등장하지 않음

아래는 현재 코드가 쓰고 있지만 **12개 강의 본문 어디에도 나오지 않습니다.**
반드시 대체해야 합니다.

| 금지 | 쓰인 곳 | 대체 방법 |
|---|---|---|
| `Math.pow()` | common.js `round()`, main.js Lombardi 공식, program.js 복리 계산 | `toFixed()` 사용 · 거듭제곱은 `for` 반복문으로 누적 곱셈 · Lombardi 공식은 제외 |
| `isNaN()` | main.js · program.js · plate.js 입력 검증 | 빈 문자열 검사 + 범위 비교로 대체 |
| `clearInterval()` | index.js 마우스 호버 시 정지 | 해당 기능 제거 (`setInterval`만 사용) |
| `getAttribute()` | index.js 점 클릭, main.js 탭 | `event.target.id` 로 구분 (06에서 사용) |
| `폼.reset()` | contact.js 지우기 버튼 | 각 `input.value = ""` 로 직접 비우기 |
| `var` | 전 파일 | `const` / `let` 로 전환 (강의는 전부 `const`·`let`) |

> 판정 근거: 추출한 강의 본문 텍스트 전체에 대해 문자열 검색을 수행했고,
> 위 항목은 모두 **0회**였습니다. 다만 슬라이드 이미지 안의 코드까지는
> 검색되지 않으므로, 수업 중 다뤘다면 사용해도 됩니다.

---

## 4. 반대로, 쓰지 않고 있었지만 쓸 수 있는 것

강의 범위가 넓어지면서 아래가 가능해졌습니다.

- **`localStorage` (17)** — 운동 기록을 브라우저에 저장할 수 있습니다.
  "기록을 등록하면 발전했는지 확인한다"는 원래 기획 의도를 제대로 구현할 수 있습니다.
- **`<canvas>` (14)** — 1RM 변화 추이나 주차별 증량 곡선을 **그래프로** 그릴 수 있습니다.
- **`Date` (08)** — 기록에 날짜를 붙일 수 있습니다.
- **`JSON` (17)** — 기록 목록을 통째로 저장·복원할 수 있습니다.

---

## 5. 결론

현재 코드는 **대부분 강의 범위 안에 있으나 6가지를 고쳐야** 합니다.
그리고 `localStorage`·`canvas`가 열렸으므로, 기능을 한 단계 올릴 수 있습니다.
