/* =========================================================
   support.js - 3대 합계와 목표 도달 시점 계산
   담당 기능 : (1) 운동별 1RM 을 입력받아 3대 합계 계산
               (2) 목표 합계까지 몇 주 걸릴지, 그때가 언제인지 계산
   ========================================================= */

/* 로그인하지 않았으면 이 화면을 쓸 수 없다 */
requireLogin();

/* ---------------------------------------------------------
   1. 데이터 정의 (09 객체 만들기, 11 배열과 객체)
   big 이 true 인 세 종목을 더한 것이 흔히 말하는 "3대" 이다.
   오버헤드프레스는 3대에 넣지 않지만 입력은 함께 받는다.
   --------------------------------------------------------- */
/* 한 주에 올리는 비율. 계획 화면과 같은 2.5% 로 고정한다. */
const WEEKLY_INCREASE = 2.5;

const liftItems = [
  { id: "rmSquat", name: "스쿼트", big: true },
  { id: "rmBench", name: "벤치프레스", big: true },
  { id: "rmDeadlift", name: "데드리프트", big: true },
  { id: "rmOhp", name: "오버헤드프레스", big: false }
];

/* ---------------------------------------------------------
   2. 화면 요소 찾아 두기 (05)
   --------------------------------------------------------- */
const inputError = document.querySelector("#inputError");
const totalBtn = document.querySelector("#totalBtn");
const totalValue = document.querySelector("#totalValue");
const totalMsg = document.querySelector("#totalMsg");

const progressNow = document.querySelector("#progressNow");
const progressTarget = document.querySelector("#progressTarget");
const progressFill = document.querySelector("#progressFill");

const targetInput = document.querySelector("#targetTotal");
const targetError = document.querySelector("#targetError");
const predictBtn = document.querySelector("#predictBtn");
const weeksNeeded = document.querySelector("#weeksNeeded");
const dateNeeded = document.querySelector("#dateNeeded");
const predictMsg = document.querySelector("#predictMsg");

/* 계산해 둔 3대 합계. 목표 계산에서 다시 쓴다. */
let currentTotal = 0;

/* ---------------------------------------------------------
   3. 입력값 읽기와 검사 (10 정규표현식)
   빈칸은 "입력하지 않음" 으로 보고 합계에서 뺀다.
   잘못된 값이 있으면 null 을 돌려준다.
   --------------------------------------------------------- */
function readLifts() {
  const values = {};

  for (let i = 0; i < liftItems.length; i = i + 1) {
    const item = liftItems[i];
    const text = document.querySelector(`#${item.id}`).value.trim();

    if (text === "") {
      values[item.id] = 0;      // 빈칸은 0 으로 두고 합계에서 뺀다
      continue;
    }

    if (isNumberText(text) === false) {
      inputError.textContent = `${item.name} 칸에는 숫자만 입력해 주세요.`;
      return null;
    }

    const value = Number(text);

    if (value < 10 || value > 500) {
      inputError.textContent = `${item.name} 은 10kg 이상 500kg 이하로 입력해 주세요.`;
      return null;
    }

    values[item.id] = value;
  }

  inputError.textContent = "";
  return values;
}

/* ---------------------------------------------------------
   4. 3대 합계 구하기
   올바르게 계산했으면 true 를 돌려준다.
   --------------------------------------------------------- */
function calcTotal() {
  const values = readLifts();

  if (values === null) {
    return false;
  }

  /* --- 3대 합계 구하기 --- */
  let sum = 0;
  let bigCount = 0;

  liftItems.forEach((item) => {
    if (item.big === true && values[item.id] > 0) {
      sum = sum + values[item.id];
      bigCount = bigCount + 1;
    }
  });

  currentTotal = round1(sum);

  /* --- 큰 숫자와 안내 문구 --- */
  if (bigCount === 0) {
    totalValue.textContent = "-";
    totalMsg.textContent = "스쿼트 · 벤치프레스 · 데드리프트 중 하나라도 넣어 보세요.";
  } else {
    totalValue.textContent = currentTotal;

    if (bigCount === 3) {
      totalMsg.textContent = "스쿼트 · 벤치프레스 · 데드리프트를 더한 값이에요.";
    } else {
      totalMsg.textContent = `3대 중 ${bigCount}종목만 넣으셨어요. 나머지도 넣으면 정확해집니다.`;
    }
  }

  return true;
}

/* ---------------------------------------------------------
   5. 목표까지 몇 주 걸릴지 센다 (03 제어문의 while)
   목표에 닿을 때까지 한 주씩 증량해 보면서 주를 센다.
   영영 닿지 못하는 경우를 대비해 520주(10년)에서 멈춘다.
   --------------------------------------------------------- */
function countWeeksToTarget(start, target, rate) {
  let value = start;
  let weeks = 0;

  while (value < target && weeks < 520) {
    value = value * (1 + rate / 100);
    weeks = weeks + 1;
  }

  return weeks;
}

/* ---------------------------------------------------------
   6. 오늘부터 N주 뒤가 몇 년 몇 월인지 구한다 (08 Date)
   --------------------------------------------------------- */
function dateAfterWeeks(weeks) {
  const day = new Date();
  day.setDate(day.getDate() + weeks * 7);

  return `${day.getFullYear()}년 ${day.getMonth() + 1}월쯤`;
}

/* ---------------------------------------------------------
   6-1. 목표까지 얼마나 왔는지 막대로 보여 준다
   숫자만 보는 것보다 남은 거리가 한눈에 들어온다.
   --------------------------------------------------------- */
function drawProgress(now, target) {
  progressNow.textContent = now;
  progressTarget.textContent = target;

  let percent = (now / target) * 100;

  if (percent > 100) {
    percent = 100;
  }

  progressFill.style.width = `${round1(percent)}%`;

  if (now >= target) {
    progressFill.classList.add("done");
  } else {
    progressFill.classList.remove("done");
  }
}

function clearProgress() {
  progressNow.textContent = "-";
  progressTarget.textContent = "-";
  progressFill.style.width = "0%";
  progressFill.classList.remove("done");
}

/* ---------------------------------------------------------
   7. 목표 계산 실행
   입력칸을 고치고 합계를 다시 내지 않은 채 누를 수 있으므로,
   목표를 계산하기 전에 합계부터 한 번 구한다.
   --------------------------------------------------------- */
function predict() {
  if (calcTotal() === false) {
    return;
  }

  if (currentTotal === 0) {
    targetError.textContent = "";
    weeksNeeded.textContent = "-";
    dateNeeded.textContent = "-";
    predictMsg.textContent = "먼저 위에 운동별 1RM 을 넣어 주세요.";
    clearProgress();
    return;
  }

  const targetText = targetInput.value.trim();

  if (targetText === "") {
    targetError.textContent = "목표 합계를 입력해 주세요.";
    return;
  }
  if (isNumberText(targetText) === false) {
    targetError.textContent = "숫자만 입력해 주세요.";
    return;
  }

  const target = Number(targetText);

  if (target < 30 || target > 1000) {
    targetError.textContent = "목표는 30kg 이상 1000kg 이하로 입력해 주세요.";
    return;
  }

  targetError.textContent = "";

  /* 이미 목표를 넘었다면 계산할 필요가 없다 */
  if (currentTotal >= target) {
    weeksNeeded.textContent = "이미 달성";
    dateNeeded.textContent = `지금 ${currentTotal}kg`;
    predictMsg.textContent = "축하해요. 목표를 이미 넘었어요. 더 높은 목표를 넣어 보세요.";
    drawProgress(currentTotal, target);
    return;
  }

  const weeks = countWeeksToTarget(currentTotal, target, WEEKLY_INCREASE);

  if (weeks >= 520) {
    weeksNeeded.textContent = "계산 불가";
    dateNeeded.textContent = "-";
    predictMsg.textContent = "목표가 너무 멀어요. 조금 낮춰 보세요.";
    clearProgress();
    return;
  }

  drawProgress(currentTotal, target);
  weeksNeeded.textContent = `약 ${weeks}주`;
  dateNeeded.textContent = dateAfterWeeks(weeks);
  predictMsg.textContent =
    `지금 ${currentTotal}kg 에서 ${target}kg 까지 약 ${weeks}주 걸려요. ` +
    "실제로는 더디게 오를 수 있으니 여유를 두고 보세요.";
}

/* ---------------------------------------------------------
   8. 이벤트 연결 및 첫 실행
   입력하는 동안에는 결과를 바꾸지 않고 안내 문구만 지운다.
   --------------------------------------------------------- */
/* 합계만 다시 내면 아래 진행률 막대가 옛 합계로 남아,
   한 화면에 서로 다른 숫자가 둘 뜬다. 그래서 예측까지 함께 돌린다. */
totalBtn.addEventListener("click", predict);
predictBtn.addEventListener("click", predict);

liftItems.forEach((item) => {
  document.querySelector(`#${item.id}`).addEventListener("input", () => {
    inputError.textContent = "";
  });
});

targetInput.addEventListener("input", () => {
  targetError.textContent = "";
  predictMsg.textContent = "";
});

calcTotal();
predict();
