/* =========================================================
   common.js - 모든 페이지가 함께 쓰는 스크립트
   담당 기능 : (1) 모바일 메뉴 열고 닫기
               (2) 현재 페이지 메뉴 항목 강조
   사용 문법 : DOM 선택, 이벤트 처리, 문자열 메서드, 배열 반복
   ========================================================= */

/* ---------------------------------------------------------
   1. 모바일 햄버거 메뉴
   화면이 좁을 때 ☰ 버튼을 누르면 메뉴 목록이 펼쳐진다.
   CSS 의 .menu.open 클래스를 붙였다 뗐다 하는 방식이다.
   --------------------------------------------------------- */
var menuToggle = document.getElementById("menuToggle");
var menu = document.getElementById("menu");

if (menuToggle !== null && menu !== null) {
  menuToggle.addEventListener("click", function () {
    menu.classList.toggle("open");
  });
}

/* ---------------------------------------------------------
   2. 현재 페이지 메뉴 강조
   주소창의 파일 이름과 메뉴 링크의 href 를 비교해서
   같으면 .active 클래스를 붙인다.
   --------------------------------------------------------- */

/* 주소에서 파일 이름만 잘라 낸다. 예) ".../main.html" -> "main.html" */
function getCurrentFileName() {
  var path = window.location.pathname;          // 예: /1rm/main.html
  var parts = path.split("/");                  // ["", "1rm", "main.html"]
  var last = parts[parts.length - 1];           // "main.html"

  /* 주소가 폴더로 끝나면 (예: ".../1rm/") 기본 문서는 index.html 이다 */
  if (last === "") {
    last = "index.html";
  }
  return last;
}

function highlightCurrentMenu() {
  var current = getCurrentFileName();
  var links = document.querySelectorAll(".menu a");

  for (var i = 0; i < links.length; i = i + 1) {
    var href = links[i].getAttribute("href");
    if (href === current) {
      links[i].classList.add("active");
    }
  }
}

highlightCurrentMenu();

/* ---------------------------------------------------------
   3. 여러 페이지에서 쓰는 작은 도우미 함수들
   --------------------------------------------------------- */

/* 소수점 자리를 정해서 반올림한다. 예) round(102.347, 1) -> 102.3 */
function round(value, digits) {
  var factor = Math.pow(10, digits);
  return Math.round(value * factor) / factor;
}

/* 바벨에 실제로 올릴 수 있도록 2.5kg 단위로 반올림한다 */
function roundToPlate(value) {
  return Math.round(value / 2.5) * 2.5;
}

/* 표의 한 줄(tr)을 만들어서 돌려준다.
   values : 칸에 넣을 값들의 배열
   isHead : true 면 th, false 면 td 로 만든다 */
function createRow(values, isHead) {
  var tr = document.createElement("tr");

  for (var i = 0; i < values.length; i = i + 1) {
    var cell = document.createElement(isHead ? "th" : "td");
    cell.textContent = values[i];
    tr.appendChild(cell);
  }
  return tr;
}

/* tbody 안의 내용을 모두 지운다 */
function clearTable(tbody) {
  tbody.innerHTML = "";
}
