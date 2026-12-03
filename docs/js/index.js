/* =========================================================
   index.js - 홈 화면
   담당 기능 : (1) 배너 슬라이드쇼
               (2) 손잡이를 끌면 1RM 이 바로 바뀌는 체험 영역
               (3) 로그인한 사람에게 내 현황 보여 주기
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
/* 지금 마우스가 배너 위에 있는지 */
let hovering = false;

dots.forEach((dot) => {
  dot.addEventListener("click", (e) => {
    const index = Number(e.target.id.split("-")[1]);

    stopAutoPlay();
    showSlide(index);

    /* 마우스를 올려 멈춰 둔 상태라면 다시 돌리지 않는다.
       읽는 중에 배너가 넘어가 버리는 것을 막기 위해서다. */
    if (hovering === false) {
      startAutoPlay();    // 3초를 처음부터 다시 센다
    }
  });
});

/* ---------------------------------------------------------
   5. 마우스를 올리면 멈추고, 치우면 다시 넘어간다
   읽는 중에 배너가 바뀌어 버리는 불편을 줄이기 위한 처리이다.
   --------------------------------------------------------- */
slider.addEventListener("mouseenter", () => {
  hovering = true;
  stopAutoPlay();
});

slider.addEventListener("mouseleave", () => {
  hovering = false;
  startAutoPlay();
});

/* ---------------------------------------------------------
   6. 페이지가 열리면 자동 넘김을 시작한다
   --------------------------------------------------------- */
startAutoPlay();

/* =========================================================
   7. 체험 영역 — 끌면 바로 바뀐다
   로그인하지 않아도 손잡이를 움직이면 숫자가 따라온다.
   이 사이트가 무엇을 하는 곳인지 설명 없이 보여 주는 부분이다.
   ========================================================= */
const tryWeight = document.querySelector("#tryWeight");
const tryReps = document.querySelector("#tryReps");
const tryWeightLabel = document.querySelector("#tryWeightLabel");
const tryRepsLabel = document.querySelector("#tryRepsLabel");
const tryRM = document.querySelector("#tryRM");
const tryFill = document.querySelector("#tryFill");
const tryMsg = document.querySelector("#tryMsg");

/* 막대의 가장 오른쪽이 몇 kg 인지 */
const TRY_MAX = 250;

/* 측정 화면과 같은 네 공식의 평균 */
function tryEstimate(weight, reps) {
  if (reps === 1) {
    return weight;
  }

  const epley = weight * (1 + reps / 30);
  const brzycki = (weight * 36) / (37 - reps);
  const oconner = weight * (1 + reps / 40);
  const lander = (100 * weight) / (101.3 - 2.67123 * reps);

  return Number(((epley + brzycki + oconner + lander) / 4).toFixed(1));
}

function drawTry() {
  const weight = Number(tryWeight.value);
  const reps = Number(tryReps.value);
  const rm = tryEstimate(weight, reps);

  /* 손잡이 옆 숫자는 끄는 즉시 따라와야 하므로 바로 넣는다 */
  tryWeightLabel.textContent = weight;
  tryRepsLabel.textContent = reps;

  /* 큰 숫자는 세어 올리고, 막대는 늘어난다 */
  countTo(tryRM, rm, 1);
  tryFill.style.width = `${(rm / TRY_MAX) * 100}%`;

  /* 지금 든 무게보다 얼마나 더 들 수 있다는 뜻인지 한 줄로 풀어 준다 */
  const more = Number((rm - weight).toFixed(1));

  if (reps === 1) {
    tryMsg.textContent = "한 번만 들었다면 그 무게가 곧 최대 무게예요.";
  } else {
    tryMsg.textContent =
      `${weight}kg 을 ${reps}번 들 수 있다면, 한 번은 ${rm}kg 까지 들 수 있다는 뜻이에요. ` +
      `지금 무게보다 ${more}kg 더 무겁습니다.`;
  }
}

if (tryWeight !== null) {
  /* input 은 끄는 동안 계속 일어나므로 손잡이를 따라 숫자가 움직인다 */
  tryWeight.addEventListener("input", drawTry);
  tryReps.addEventListener("input", drawTry);

  drawTry();
}

/* =========================================================
   8. 내 현황 — 로그인했을 때만 채운다
   ========================================================= */
const mineCard = document.querySelector("#mineCard");

const liftLabels = {
  squat: "스쿼트",
  bench: "벤치프레스",
  deadlift: "데드리프트",
  ohp: "오버헤드프레스"
};

async function drawMine() {
  if (mineCard === null || isLoggedIn() === false) {
    return;
  }

  const result = await fetchRecords();

  if (result.ok !== true || result.records.length === 0) {
    return;
  }

  const records = result.records;

  /* 종목마다 가장 최근 기록을 찾는다 */
  const latest = {};

  records.forEach((record) => {
    latest[record.lift] = record;
  });

  /* 3대 합계 */
  let total = 0;
  ["squat", "bench", "deadlift"].forEach((lift) => {
    if (latest[lift] !== undefined) {
      total = total + latest[lift].rm;
    }
  });

  /* 가장 마지막에 넣은 기록 */
  const last = records[records.length - 1];

  document.querySelector("#mineName").textContent = getUser().name;
  countTo(document.querySelector("#mineTotal"), Number(total.toFixed(1)), 1);
  countTo(document.querySelector("#mineCount"), records.length, 0);
  document.querySelector("#mineLast").textContent = `${liftLabels[last.lift]} ${last.rm}kg`;
  document.querySelector("#mineLastDate").textContent = last.date;

  mineCard.style.display = "block";
}

drawMine();
