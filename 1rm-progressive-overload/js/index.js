/* =========================================================
   index.js - 홈 화면 배너 슬라이드쇼
   담당 기능 : 3초마다 배너가 자동으로 넘어가고,
               아래 점을 누르면 해당 배너로 바로 이동한다.
   사용 강의 : 05 DOM / 06 이벤트 / 08 내장 객체(setInterval)
               10 문자열과 배열
   ========================================================= */

const slides = document.querySelectorAll(".slide");
const dots = document.querySelectorAll(".dot");

let currentIndex = 0;   // 지금 보이는 슬라이드 번호 (0부터 시작)

/* ---------------------------------------------------------
   1. 지정한 번호의 슬라이드를 보여 준다
   .on 클래스가 붙은 것만 화면에 나타나도록 CSS 가 되어 있다. (05)
   --------------------------------------------------------- */
function showSlide(index) {
  /* 번호가 범위를 벗어나면 처음으로 되돌린다 (03 제어문) */
  if (index >= slides.length) {
    index = 0;
  }
  if (index < 0) {
    index = slides.length - 1;
  }

  /* 먼저 모든 슬라이드와 점에서 .on 을 뗀다 (06 forEach) */
  slides.forEach((slide) => slide.classList.remove("on"));
  dots.forEach((dot) => dot.classList.remove("on"));

  slides[index].classList.add("on");
  dots[index].classList.add("on");
  currentIndex = index;
}

/* ---------------------------------------------------------
   2. 다음 슬라이드로 넘긴다
   --------------------------------------------------------- */
function nextSlide() {
  showSlide(currentIndex + 1);
}

/* ---------------------------------------------------------
   3. 점을 누르면 그 슬라이드로 이동 (06 event.target)
   버튼의 id 가 "dot-0" 모양이므로 "-" 로 잘라 번호를 얻는다. (10)
   --------------------------------------------------------- */
dots.forEach((dot) => {
  dot.addEventListener("click", (e) => {
    const index = Number(e.target.id.split("-")[1]);
    showSlide(index);
  });
});

/* ---------------------------------------------------------
   4. 3초마다 자동으로 넘기기 (08 setInterval)
   --------------------------------------------------------- */
setInterval(nextSlide, 3000);   // 3000밀리초 = 3초
