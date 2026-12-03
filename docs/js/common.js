/* =========================================================
   common.js - 모든 페이지가 함께 쓰는 스크립트
   담당 기능 : (1) 모바일 메뉴 열고 닫기
               (2) 현재 페이지 메뉴 항목 강조
               (3) 헤더에 로그인한 사람 표시하기
               (4) 여러 페이지가 함께 쓰는 도우미 함수

   운동 기록은 서버에 저장한다. 서버를 부르는 부분은 api.js 에 있다.
   ========================================================= */

/* ---------------------------------------------------------
   1. 모바일 햄버거 메뉴
   화면이 좁을 때 ☰ 버튼을 누르면 메뉴 목록이 펼쳐진다.
   CSS 의 .menu.open 클래스를 붙였다 뗐다 하는 방식이다. (05)
   --------------------------------------------------------- */
const menuToggle = document.querySelector("#menuToggle");
const menu = document.querySelector("#menu");

if (menuToggle !== null) {
  menuToggle.addEventListener("click", () => {
    menu.classList.toggle("open");
  });
}

/* ---------------------------------------------------------
   2. 현재 페이지 메뉴 강조
   주소에서 파일 이름을 잘라 내어 메뉴 링크와 비교한다. (10)
   --------------------------------------------------------- */
function getCurrentFileName() {
  const parts = window.location.pathname.split("/");
  const last = parts[parts.length - 1];

  /* 주소가 폴더로 끝나면 기본 문서는 index.html 이다 */
  if (last === "") {
    return "index.html";
  }
  return last;
}

const menuLinks = document.querySelectorAll(".menu a");
const currentFile = getCurrentFileName();

/* 링크의 href 프로퍼티에서도 파일 이름만 잘라 내어 비교한다. (10) */
menuLinks.forEach((link) => {
  const hrefParts = link.href.split("/");
  const fileName = hrefParts[hrefParts.length - 1];

  if (fileName === currentFile) {
    link.classList.add("active");
  }
});

/* ---------------------------------------------------------
   3. 헤더에 로그인한 사람 표시하기
   메뉴 오른쪽에 이름과 역할을 보여 주고 로그아웃 버튼을 단다.
   기록 하나는 서버에서 이런 객체로 온다.
     { id: 1, userId: "test", lift: "squat",
       date: "2026-11-10", weight: 80, reps: 5, rm: 91.1 }
   --------------------------------------------------------- */
function drawUserBox() {
  const box = document.querySelector("#userBox");

  if (box === null) {
    return;
  }

  const user = getUser();

  if (user === null) {
    box.innerHTML = `<a class="btn-mini" href="login.html">로그인</a>`;
    return;
  }

  const roleText = user.role === "admin" ? "관리자" : "사용자";

  /* 이름은 사람이 넣는 값이므로 HTML 로 붙이지 않고 글자로만 넣는다 */
  const chip = document.createElement("span");
  chip.className = "user-chip";

  const nameSpan = document.createElement("span");
  nameSpan.className = "name";
  nameSpan.textContent = user.name;

  const roleSpan = document.createElement("span");
  roleSpan.className = user.role === "admin" ? "role admin" : "role";
  roleSpan.textContent = roleText;

  chip.appendChild(nameSpan);
  chip.appendChild(roleSpan);

  const logoutBtn = document.createElement("button");
  logoutBtn.className = "btn-mini";
  logoutBtn.textContent = "로그아웃";
  logoutBtn.addEventListener("click", () => {
    clearLogin();
    goLogin();
  });

  box.innerHTML = "";
  box.appendChild(chip);
  box.appendChild(logoutBtn);
}

drawUserBox();

/* 관리자에게만 보이는 메뉴 항목을 켠다 */
function showAdminMenu() {
  const item = document.querySelector("#adminMenuItem");
  const user = getUser();

  if (item === null || user === null) {
    return;
  }

  if (user.role === "admin") {
    item.style.display = "block";
  }
}

showAdminMenu();

/* ---------------------------------------------------------
   4. 오늘 날짜를 "2026-11-11" 모양의 문자열로 만든다 (08 Date)
   --------------------------------------------------------- */
function todayText() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;   // getMonth()는 0부터 시작한다
  const date = now.getDate();

  return `${year}-${twoDigits(month)}-${twoDigits(date)}`;
}

/* 한 자리 숫자 앞에 0을 붙인다. 예) 9 -> "09" */
function twoDigits(number) {
  if (number < 10) {
    return `0${number}`;
  }
  return `${number}`;
}

/* ---------------------------------------------------------
   5. 숫자 다듬기 (08 내장 객체)
   toFixed()는 문자열을 돌려주므로 Number()로 다시 숫자로 바꾼다. (02)
   --------------------------------------------------------- */
function round1(value) {
  return Number(value.toFixed(1));
}

function round2(value) {
  return Number(value.toFixed(2));
}

/* 바벨에 실제로 올릴 수 있도록 2.5kg 단위로 반올림한다 */
function roundToPlate(value) {
  return Math.round(value / 2.5) * 2.5;
}

/* ---------------------------------------------------------
   6. 입력값이 숫자인지 검사한다 (10 정규표현식)
   "숫자로 시작해서 숫자로 끝나고, 소수점은 하나까지" 라는 뜻이다.
   이렇게 하면 "12abc" 같은 값도 걸러낼 수 있다.
   --------------------------------------------------------- */
const numberRule = /^[0-9]+(\.[0-9]+)?$/;

function isNumberText(text) {
  return numberRule.test(text);
}

/* ---------------------------------------------------------
   7. 표 만들기 도우미 (07 DOM 활용하기)
   --------------------------------------------------------- */

/* 값 배열을 받아 표의 한 줄(tr)을 만들어 돌려준다 */
function createRow(values) {
  const tr = document.createElement("tr");

  values.forEach((value) => {
    const td = document.createElement("td");
    td.textContent = value;
    tr.appendChild(td);
  });
  return tr;
}

/* tbody 안의 내용을 모두 지운다 */
function clearTable(tbody) {
  tbody.innerHTML = "";
}
