/* =========================================================
   index.js - 홈 화면 배너 슬라이드쇼
   담당 기능 : 3초마다 배너가 자동으로 넘어가고,
               아래 점(dot)을 누르면 해당 배너로 바로 이동한다.
   사용 문법 : 배열, 이벤트 처리, setInterval, classList
   ========================================================= */

/* 슬라이드와 점을 모두 찾아 둔다 */
var slides = document.querySelectorAll(".slide");
var dots = document.querySelectorAll(".dot");

var currentIndex = 0;   // 지금 보이는 슬라이드 번호 (0부터 시작)
var timer = null;       // setInterval 이 돌려주는 값을 담아 둔다

/* ---------------------------------------------------------
   1. 지정한 번호의 슬라이드를 보여 준다
   .on 클래스가 붙은 것만 화면에 나타나도록 CSS 가 되어 있다.
   --------------------------------------------------------- */
function showSlide(index) {
  /* 먼저 모든 슬라이드와 점에서 .on 을 뗀다 */
  for (var i = 0; i < slides.length; i = i + 1) {
    slides[i].classList.remove("on");
    dots[i].classList.remove("on");
  }

  /* 번호가 범위를 벗어나면 처음으로 되돌린다 */
  if (index >= slides.length) {
    index = 0;
  }
  if (index < 0) {
    index = slides.length - 1;
  }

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
   3. 자동 재생 시작 / 정지
   --------------------------------------------------------- */
function startAutoPlay() {
  timer = setInterval(nextSlide, 3000);   // 3000밀리초 = 3초
}

function stopAutoPlay() {
  clearInterval(timer);
}

/* ---------------------------------------------------------
   4. 점(dot)을 누르면 그 슬라이드로 이동
   data-index 속성에 몇 번째인지 적어 두었다.
   --------------------------------------------------------- */
for (var i = 0; i < dots.length; i = i + 1) {
  dots[i].addEventListener("click", function (event) {
    var index = Number(event.target.getAttribute("data-index"));

    stopAutoPlay();      // 사용자가 직접 골랐으니 자동 재생을 잠시 멈추고
    showSlide(index);    // 그 슬라이드를 보여 준 뒤
    startAutoPlay();     // 다시 자동 재생을 시작한다
  });
}

/* ---------------------------------------------------------
   5. 마우스를 올리면 멈추고, 치우면 다시 돈다
   읽는 중에 넘어가 버리는 불편을 막기 위한 처리이다.
   --------------------------------------------------------- */
var slider = document.getElementById("slider");

if (slider !== null) {
  slider.addEventListener("mouseenter", stopAutoPlay);
  slider.addEventListener("mouseleave", startAutoPlay);
}

/* 페이지가 열리면 자동 재생을 시작한다 */
startAutoPlay();
