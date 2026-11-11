/* =========================================================
   common.js - 모든 페이지가 함께 쓰는 스크립트
   담당 기능 : (1) 모바일 메뉴 열고 닫기
               (2) 현재 페이지 메뉴 항목 강조
               (3) 기록 저장소(localStorage) 읽기·쓰기
               (4) 여러 페이지가 함께 쓰는 도우미 함수
   사용 강의 : 05 DOM의 기초 / 06 이벤트 / 08 내장 객체
               10 문자열과 배열 / 17 웹 API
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
   3. 기록 저장소 (17 웹 API 활용하기)
   운동 기록을 브라우저의 localStorage 에 JSON 형태로 보관한다.
   기록 하나는 다음과 같은 객체이다. (09, 11)
     { date: "2026-11-11", event: "squat", weight: 80, reps: 5, rm: 91.1 }
   --------------------------------------------------------- */
const STORAGE_KEY = "overload-records";

/* 저장된 기록을 배열로 읽어 온다. 아무것도 없으면 빈 배열. */
function loadRecords() {
  if (localStorage.getItem(STORAGE_KEY) === null) {
    return [];
  }
  return JSON.parse(localStorage.getItem(STORAGE_KEY));
}

/* 기록 배열을 통째로 저장한다. */
function saveRecords(records) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

/* 기록 하나를 맨 뒤에 추가한다. (10 배열의 push) */
function addRecord(record) {
  const records = loadRecords();
  records.push(record);
  saveRecords(records);
}

/* 특정 종목의 기록만 골라 낸다. */
function getRecordsOf(eventName) {
  const records = loadRecords();
  const picked = [];

  records.forEach((record) => {
    if (record.event === eventName) {
      picked.push(record);
    }
  });
  return picked;
}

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
