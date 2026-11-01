/* =========================================================
   main.js - 1RM(1회 최대 반복 중량) 계산
   담당 기능 : (1) 종목 선택 탭 전환
               (2) 무게와 반복 수로 1RM 추정 (공식 5가지)
               (3) 공식별 비교표와 강도별 중량표를 표로 생성
   사용 문법 : 객체, 배열, 함수, 제어문, Math 객체, DOM 생성
   ========================================================= */

/* ---------------------------------------------------------
   1. 데이터 정의
   --------------------------------------------------------- */

/* 종목별 정보를 객체로 묶어 둔다 (강의: 자바스크립트 객체 만들기) */
var events = {
  squat: { name: "스쿼트", step: 5, tip: "하체 종목은 보통 한 번에 5kg씩 올립니다." },
  bench: { name: "벤치프레스", step: 2.5, tip: "상체 종목은 2.5kg씩 올리는 편이 안전합니다." },
  deadlift: { name: "데드리프트", step: 5, tip: "가장 무거운 종목이라 피로가 크게 쌓입니다." },
  ohp: { name: "오버헤드프레스", step: 2.5, tip: "증량이 가장 더딘 종목입니다. 1.25kg씩도 씁니다." }
};

var currentEvent = "squat";   // 지금 선택된 종목

/* 1RM 추정 공식 5가지를 배열에 담는다.
   각 항목은 이름 / 식 설명 / 계산 함수를 가진다. */
var formulas = [
  {
    name: "Epley",
    text: "w × (1 + r ÷ 30)",
    calc: function (w, r) { return w * (1 + r / 30); }
  },
  {
    name: "Brzycki",
    text: "w × 36 ÷ (37 − r)",
    calc: function (w, r) { return w * 36 / (37 - r); }
  },
  {
    name: "Lombardi",
    text: "w × r^0.10",
    calc: function (w, r) { return w * Math.pow(r, 0.1); }
  },
  {
    name: "O'Conner",
    text: "w × (1 + r ÷ 40)",
    calc: function (w, r) { return w * (1 + r / 40); }
  },
  {
    name: "Lander",
    text: "100w ÷ (101.3 − 2.67123r)",
    calc: function (w, r) { return 100 * w / (101.3 - 2.67123 * r); }
  }
];

/* 강도표에 쓸 자료: 강도(%)와 그 강도에서 보통 가능한 반복 수 */
var intensityTable = [
  { percent: 100, reps: 1 },
  { percent: 95, reps: 2 },
  { percent: 93, reps: 3 },
  { percent: 90, reps: 4 },
  { percent: 87, reps: 5 },
  { percent: 85, reps: 6 },
  { percent: 80, reps: 8 },
  { percent: 75, reps: 10 },
  { percent: 70, reps: 12 },
  { percent: 65, reps: 15 }
];

/* ---------------------------------------------------------
   2. 화면 요소 찾아 두기
   --------------------------------------------------------- */
var weightInput = document.getElementById("weight");
var repsInput = document.getElementById("reps");
var inputError = document.getElementById("inputError");
var calcBtn = document.getElementById("calcBtn");
var resetBtn = document.getElementById("resetBtn");
var eventHint = document.getElementById("eventHint");

var rmValue = document.getElementById("rmValue");
var statPercent = document.getElementById("statPercent");
var statVolume = document.getElementById("statVolume");
var statTrust = document.getElementById("statTrust");

var formulaBody = document.getElementById("formulaBody");
var intensityBody = document.getElementById("intensityBody");

/* 지난 기록과 비교하는 영역 */
var prevWeightInput = document.getElementById("prevWeight");
var prevRepsInput = document.getElementById("prevReps");
var compareError = document.getElementById("compareError");
var diffValue = document.getElementById("diffValue");
var diffComment = document.getElementById("diffComment");
var prevRM = document.getElementById("prevRM");
var diffRate = document.getElementById("diffRate");
var diffJudge = document.getElementById("diffJudge");

/* ---------------------------------------------------------
   3. 종목 선택 탭
   누른 버튼에만 .active 를 남기고 나머지는 뗀다.
   --------------------------------------------------------- */
var tabs = document.querySelectorAll(".tab");

for (var i = 0; i < tabs.length; i = i + 1) {
  tabs[i].addEventListener("click", function (event) {
    var clicked = event.target;

    for (var j = 0; j < tabs.length; j = j + 1) {
      tabs[j].classList.remove("active");
    }
    clicked.classList.add("active");

    currentEvent = clicked.getAttribute("data-event");
    showEventHint();
    calculate();          // 종목을 바꾸면 결과도 다시 계산한다
  });
}

function showEventHint() {
  eventHint.textContent = events[currentEvent].name + " · " + events[currentEvent].tip;
}

/* ---------------------------------------------------------
   4. 입력값 검사
   올바르면 true, 잘못되었으면 메시지를 띄우고 false 를 돌려준다.
   --------------------------------------------------------- */
function validateInput(weight, reps) {
  if (isNaN(weight) || isNaN(reps)) {
    inputError.textContent = "숫자를 입력해 주세요.";
    return false;
  }
  if (weight <= 0) {
    inputError.textContent = "무게는 0보다 커야 합니다.";
    return false;
  }
  if (weight > 500) {
    inputError.textContent = "무게는 500kg 이하로 입력해 주세요.";
    return false;
  }
  if (reps < 1) {
    inputError.textContent = "반복 횟수는 1회 이상이어야 합니다.";
    return false;
  }
  if (reps > 12) {
    inputError.textContent = "반복이 12회를 넘으면 추정이 부정확합니다. 12회 이하로 입력해 주세요.";
    return false;
  }

  inputError.textContent = "";
  return true;
}

/* ---------------------------------------------------------
   5. 추정 신뢰도
   반복 수가 적을수록 1RM 추정이 정확하다.
   --------------------------------------------------------- */
function getTrustLevel(reps) {
  if (reps <= 3) {
    return "매우 높음";
  } else if (reps <= 5) {
    return "높음";
  } else if (reps <= 8) {
    return "보통";
  } else {
    return "낮음";
  }
}

/* ---------------------------------------------------------
   6. 훈련 목적 분류
   --------------------------------------------------------- */
function getPurpose(percent) {
  if (percent >= 90) {
    return "최대 근력";
  } else if (percent >= 80) {
    return "근력";
  } else if (percent >= 70) {
    return "근비대";
  } else {
    return "근지구력";
  }
}

/* ---------------------------------------------------------
   7. 공식 5가지를 모두 계산한다
   돌려주는 값 : list(공식별 결과 배열), average(평균값)
   --------------------------------------------------------- */
function estimateAll(weight, reps) {
  var list = [];
  var sum = 0;

  for (var i = 0; i < formulas.length; i = i + 1) {
    var value;

    /* 1회를 들었다면 그 무게가 곧 1RM 이다.
       공식에 그대로 넣으면 오히려 실제보다 크게 나오므로 따로 처리한다. */
    if (reps === 1) {
      value = weight;
    } else {
      value = formulas[i].calc(weight, reps);
    }

    list.push(value);
    sum = sum + value;
  }

  return { list: list, average: sum / formulas.length };
}

/* ---------------------------------------------------------
   8. 핵심 계산
   --------------------------------------------------------- */
function calculate() {
  var weight = Number(weightInput.value);
  var reps = Number(repsInput.value);

  if (validateInput(weight, reps) === false) {
    return;     // 입력이 잘못되었으면 계산하지 않는다
  }

  var estimate = estimateAll(weight, reps);
  var results = estimate.list;
  var average = estimate.average;

  /* --- 큰 숫자로 평균값 표시 --- */
  rmValue.textContent = round(average, 1);

  /* --- 요약 숫자 3개 --- */
  statPercent.textContent = Math.round(weight / average * 100) + "%";
  statVolume.textContent = round(weight * reps, 0) + "kg";
  statTrust.textContent = getTrustLevel(reps);

  /* --- 공식별 비교표 만들기 --- */
  drawFormulaTable(results, average);

  /* --- 강도별 중량표 만들기 --- */
  drawIntensityTable(average);

  /* --- 지난 기록과 비교하기 --- */
  compareWithPrevious(average);
}

/* ---------------------------------------------------------
   8-1. 지난 기록과 비교해서 발전 여부를 알려 준다
   같은 방식으로 지난 1RM을 추정한 뒤 오늘 값과 뺄셈한다.
   --------------------------------------------------------- */
function compareWithPrevious(todayRM) {
  var prevW = Number(prevWeightInput.value);
  var prevR = Number(prevRepsInput.value);

  /* 지난 기록이 비어 있거나 잘못되었으면 비교하지 않는다 */
  if (isNaN(prevW) || isNaN(prevR) || prevW <= 0 || prevR < 1 || prevR > 12) {
    compareError.textContent = "지난 기록을 올바르게 입력하면 비교해 드립니다.";
    diffValue.textContent = "-";
    prevRM.textContent = "-";
    diffRate.textContent = "-";
    diffJudge.textContent = "-";
    return;
  }

  compareError.textContent = "";

  var past = estimateAll(prevW, prevR).average;
  var diff = todayRM - past;
  var rate = diff / past * 100;

  /* 큰 숫자에 부호를 붙여서 보여 준다 */
  diffValue.textContent = (diff >= 0 ? "+" : "") + round(diff, 1);
  prevRM.textContent = round(past, 1) + "kg";
  diffRate.textContent = (rate >= 0 ? "+" : "") + round(rate, 1) + "%";

  /* 변화량에 따라 판정과 안내 문구를 달리한다 */
  if (rate >= 2) {
    diffJudge.textContent = "성장";
    diffValue.style.color = "var(--ok)";
    diffComment.textContent =
      "잘 늘고 있습니다. 지금 속도를 유지하면서 다음 주 목표를 세워 보세요.";
  } else if (rate > -1) {
    diffJudge.textContent = "정체";
    diffValue.style.color = "var(--warn)";
    diffComment.textContent =
      "거의 제자리입니다. 수면·식사·회복을 점검하거나 디로드 주차를 넣어 보세요.";
  } else {
    diffJudge.textContent = "감소";
    diffValue.style.color = "var(--bad)";
    diffComment.textContent =
      "기록이 떨어졌습니다. 피로가 쌓였을 수 있으니 강도를 낮춰 회복하는 편이 좋습니다.";
  }
}

/* ---------------------------------------------------------
   8. 공식별 비교표 생성
   --------------------------------------------------------- */
function drawFormulaTable(results, average) {
  clearTable(formulaBody);

  for (var i = 0; i < formulas.length; i = i + 1) {
    var value = results[i];
    var diff = value - average;

    /* 평균보다 크면 + 를 붙여 준다 */
    var diffText = (diff >= 0 ? "+" : "") + round(diff, 1) + "kg";

    var row = createRow([
      formulas[i].name,
      formulas[i].text,
      round(value, 1) + "kg",
      diffText
    ], false);

    formulaBody.appendChild(row);
  }
}

/* ---------------------------------------------------------
   9. 강도별 중량표 생성
   --------------------------------------------------------- */
function drawIntensityTable(oneRM) {
  clearTable(intensityBody);

  for (var i = 0; i < intensityTable.length; i = i + 1) {
    var percent = intensityTable[i].percent;
    var reps = intensityTable[i].reps;

    /* 실제 바벨에 올릴 수 있도록 2.5kg 단위로 맞춘다 */
    var load = roundToPlate(oneRM * percent / 100);

    var row = createRow([
      percent + "%",
      load + "kg",
      reps + "회",
      getPurpose(percent)
    ], false);

    intensityBody.appendChild(row);
  }
}

/* ---------------------------------------------------------
   10. 초기화 버튼
   --------------------------------------------------------- */
function resetAll() {
  weightInput.value = 80;
  repsInput.value = 5;
  inputError.textContent = "";
  calculate();
}

/* ---------------------------------------------------------
   11. 이벤트 연결 및 첫 실행
   --------------------------------------------------------- */
calcBtn.addEventListener("click", calculate);
resetBtn.addEventListener("click", resetAll);

/* 입력을 바꾸는 즉시 다시 계산해 준다 */
weightInput.addEventListener("input", calculate);
repsInput.addEventListener("input", calculate);

/* 지난 기록을 바꿔도 비교 결과가 바로 갱신된다 */
prevWeightInput.addEventListener("input", calculate);
prevRepsInput.addEventListener("input", calculate);

showEventHint();
calculate();      // 페이지가 열리자마자 기본값으로 한 번 계산해 둔다
