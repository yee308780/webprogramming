/* =========================================================
   index.js - 홈 화면 배너 슬라이드쇼
   담당 기능 : 3초마다 배너가 자동으로 넘어가고,
               아래 점을 누르면 해당 배너로 바로 이동한다.
               마우스를 올리면 잠시 멈춘다.
   사용 강의 : 05 DOM / 06 이벤트 / 08 내장 객체(setInterval)
               10 문자열과 배열
   ========================================================= */

const slider = document.querySelector("#slider");
const slides = document.querySelectorAll(".slide");
const dots = document.querySelectorAll(".dot");

let currentIndex = 0;   // 지금 보이는 슬라이드 번호 (0부터 시작)
let timer = null;       // setInterval 이 돌려준 값을 담아 둔다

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
   3. 자동 넘김 시작과 정지 (08 setInterval / clearInterval)
   --------------------------------------------------------- */
function startAutoPlay() {
  /* 이미 돌고 있는 타이머를 먼저 끈다.
     점을 누르면 타이머가 하나 켜지고, 마우스를 치울 때 또 하나가 켜진다.
     끄지 않으면 타이머가 쌓여 배너가 점점 빨리 넘어간다. */
  clearInterval(timer);
  timer = setInterval(nextSlide, 3000);   // 3000밀리초 = 3초
}

function stopAutoPlay() {
  clearInterval(timer);
}

/* ---------------------------------------------------------
   4. 점을 누르면 그 슬라이드로 이동 (06 event.target)
   버튼의 id 가 "dot-0" 모양이므로 "-" 로 잘라 번호를 얻는다. (10)

   이때 타이머를 멈췄다 다시 시작한다.
   그렇게 하지 않으면 앞서 돌던 3초가 그대로 이어져,
   직접 고른 배너가 곧바로 다음 배너로 넘어가 버린다.
   --------------------------------------------------------- */
dots.forEach((dot) => {
  dot.addEventListener("click", (e) => {
    const index = Number(e.target.id.split("-")[1]);

    stopAutoPlay();
    showSlide(index);
    startAutoPlay();      // 3초를 처음부터 다시 센다
  });
});

/* ---------------------------------------------------------
   5. 마우스를 올리면 멈추고, 치우면 다시 넘어간다
   읽는 중에 배너가 바뀌어 버리는 불편을 줄이기 위한 처리이다.
   --------------------------------------------------------- */
slider.addEventListener("mouseenter", stopAutoPlay);
slider.addEventListener("mouseleave", startAutoPlay);

/* ---------------------------------------------------------
   6. 페이지가 열리면 자동 넘김을 시작한다
   --------------------------------------------------------- */
startAutoPlay();
