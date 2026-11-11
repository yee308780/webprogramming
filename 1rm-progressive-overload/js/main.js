/* =========================================================
   main.js - 1RM(1회 최대 반복 중량) 측정과 기록 저장
   담당 기능 : (1) 종목 선택 탭 전환
               (2) 무게와 반복 수로 1RM 추정 (공식 4가지)
               (3) 공식별 비교표와 강도별 중량표 생성
               (4) 직전 기록과 비교해 발전 여부 판정
               (5) 기록을 localStorage 에 저장
   사용 강의 : 02 자료형 / 03 제어문 / 05 DOM / 06 이벤트
               07 DOM 활용 / 08 내장 객체 / 09 객체
               10 문자열과 배열 / 11 배열과 객체 / 17 웹 API
   ========================================================= */

/* ---------------------------------------------------------
   1. 데이터 정의 (09 객체 만들기, 11 배열과 객체)
   --------------------------------------------------------- */

/* 종목별 정보
   step 은 그 종목에서 한 번에 올리는 것이 일반적인 증량 폭이다.
   하체 종목은 5kg, 상체 종목은 2.5kg 를 쓴다. */
const events = {
  squat: { name: "스쿼트", step: 5 },
  bench: { name: "벤치프레스", step: 2.5 },
  deadlift: { name: "데드리프트", step: 5 },
  ohp: { name: "오버헤드프레스", step: 2.5 }
};

let currentEvent = "squat";   // 지금 선택된 종목

/* 1RM 추정 공식.
   표준으로 알려진 공식은 일곱 가지인데, 그 가운데 Lombardi·Mayhew·Wathan 은
   거듭제곱이나 지수함수가 필요하다. 수업에서 Math.pow() 와 Math.exp() 를
   다루지 않았으므로, 사칙연산만으로 계산되는 아래 네 가지를 쓴다. */
const formulas = [
  { name: "Epley", calc: (w, r) => w * (1 + r / 30) },
  { name: "Brzycki", calc: (w, r) => (w * 36) / (37 - r) },
  { name: "O'Conner", calc: (w, r) => w * (1 + r / 40) },
  { name: "Lander", calc: (w, r) => (100 * w) / (101.3 - 2.67123 * r) }
];

/* ---------------------------------------------------------
   2. 화면 요소 찾아 두기 (05)
   --------------------------------------------------------- */
const weightInput = document.querySelector("#weight");
const repsInput = document.querySelector("#reps");
const inputError = document.querySelector("#inputError");
const calcBtn = document.querySelector("#calcBtn");
const saveBtn = document.querySelector("#saveBtn");
const saveMsg = document.querySelector("#saveMsg");

const rmValue = document.querySelector("#rmValue");
const formulaBody = document.querySelector("#formulaBody");

/* 다음 목표 제안 영역 */
const goalWeight = document.querySelector("#goalWeight");
const goalWeightRM = document.querySelector("#goalWeightRM");
const goalReps = document.querySelector("#goalReps");
const goalRepsRM = document.querySelector("#goalRepsRM");

/* 1RM 추이 그래프 영역 (14 캔버스) */
const chart = document.querySelector("#chart");
const ctx = chart.getContext("2d");
const axisTop = document.querySelector("#axisTop");
const axisMid = document.querySelector("#axisMid");
const axisBottom = document.querySelector("#axisBottom");
const chartFrom = document.querySelector("#chartFrom");
const chartTo = document.querySelector("#chartTo");
const chartMsg = document.querySelector("#chartMsg");

/* 그래프 바깥 여백 */
const PAD = 22;

const diffValue = document.querySelector("#diffValue");
const diffComment = document.querySelector("#diffComment");
const prevRM = document.querySelector("#prevRM");
const prevDate = document.querySelector("#prevDate");
const diffJudge = document.querySelector("#diffJudge");

const recordBody = document.querySelector("#recordBody");
const emptyMsg = document.querySelector("#emptyMsg");
const clearAllBtn = document.querySelector("#clearAllBtn");

const tabs = document.querySelectorAll(".tab");

/* 계산한 1RM 을 저장 버튼에서도 쓰기 위해 보관해 둔다 */
let currentRM = 0;

/* ---------------------------------------------------------
   3. 종목 선택 탭 (06 이벤트)
   버튼의 id 가 "tab-squat" 모양이므로 "-" 로 잘라 종목을 얻는다. (10)
   --------------------------------------------------------- */
tabs.forEach((tab) => {
  tab.addEventListener("click", (e) => {
    tabs.forEach((other) => other.classList.remove("active"));
    e.target.classList.add("active");

    currentEvent = e.target.id.split("-")[1];
    calculate();
  });
});

/* ---------------------------------------------------------
   4. 입력값 검사 (10 정규표현식)
   올바르면 true, 잘못되었으면 메시지를 띄우고 false 를 돌려준다.
   --------------------------------------------------------- */
function validateInput(weightText, repsText) {
  if (weightText === "" || repsText === "") {
    inputError.textContent = "무게와 반복 횟수를 모두 입력해 주세요.";
    return false;
  }
  if (isNumberText(weightText) === false || isNumberText(repsText) === false) {
    inputError.textContent = "숫자만 입력해 주세요.";
    return false;
  }

  const weight = Number(weightText);
  const reps = Number(repsText);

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
   5. 공식 네 가지를 모두 계산한다
   돌려주는 값 : list(공식별 결과), average(평균값)
   --------------------------------------------------------- */
function estimateAll(weight, reps) {
  const list = [];
  let sum = 0;

  formulas.forEach((formula) => {
    let value;

    /* 1회를 들었다면 그 무게가 곧 1RM 이다.
       공식에 그대로 넣으면 실제보다 크게 나오므로 따로 처리한다. */
    if (reps === 1) {
      value = weight;
    } else {
      value = formula.calc(weight, reps);
    }

    list.push(value);
    sum = sum + value;
  });

  return { list: list, average: sum / formulas.length };
}

/* ---------------------------------------------------------
   7. 핵심 계산
   --------------------------------------------------------- */
function calculate() {
  const weightText = weightInput.value.trim();
  const repsText = repsInput.value.trim();

  if (validateInput(weightText, repsText) === false) {
    return;     // 입력이 잘못되었으면 계산하지 않는다
  }

  const weight = Number(weightText);
  const reps = Number(repsText);

  const estimate = estimateAll(weight, reps);
  const average = estimate.average;
  currentRM = round1(average);

  /* --- 큰 숫자로 평균값 표시 --- */
  rmValue.textContent = currentRM;

  drawFormulaTable(estimate.list, average);
  drawNextGoal(weight, reps);
  compareWithLastRecord();
  drawRecordTable();
  drawChart();
}

/* ---------------------------------------------------------
   6-1. 1RM 추이 그래프 그리기 (14 캔버스)
   강의에서 다룬 메서드만 쓴다.
     clearRect / beginPath / moveTo / lineTo / stroke / arc / fill
   캔버스에 글자를 그리는 기능은 강의에 없으므로,
   세로축 숫자와 날짜는 캔버스 밖 HTML 요소에 적는다.
   --------------------------------------------------------- */
function drawChart() {
  const records = getRecordsOf(currentEvent);

  /* 이전에 그린 내용을 모두 지운다 */
  ctx.clearRect(0, 0, chart.width, chart.height);

  if (records.length === 0) {
    axisTop.textContent = "-";
    axisMid.textContent = "-";
    axisBottom.textContent = "-";
    chartFrom.textContent = "";
    chartTo.textContent = "";
    chartMsg.textContent = "기록을 저장하면 여기에 그래프가 그려져요.";
    return;
  }
  chartMsg.textContent = "";

  /* --- 세로축 범위 정하기 --- */
  let min = records[0].rm;
  let max = records[0].rm;

  records.forEach((record) => {
    if (record.rm < min) {
      min = record.rm;
    }
    if (record.rm > max) {
      max = record.rm;
    }
  });

  /* 기록이 하나뿐이거나 값이 모두 같으면 위아래로 여유를 준다 */
  if (max - min < 5) {
    min = min - 5;
    max = max + 5;
  }

  const innerW = chart.width - PAD * 2;
  const innerH = chart.height - PAD * 2;

  /* --- 가로 눈금선 세 줄 --- */
  ctx.strokeStyle = "#2e3845";
  ctx.lineWidth = 1;

  for (let i = 0; i <= 2; i = i + 1) {
    const y = PAD + (innerH / 2) * i;

    ctx.beginPath();
    ctx.moveTo(PAD, y);
    ctx.lineTo(chart.width - PAD, y);
    ctx.stroke();
  }

  /* --- 점의 좌표를 미리 계산해 둔다 (11 배열과 객체) --- */
  const points = [];

  records.forEach((record, index) => {
    let x;

    if (records.length === 1) {
      x = PAD + innerW / 2;        // 점이 하나면 가운데에 찍는다
    } else {
      x = PAD + (innerW / (records.length - 1)) * index;
    }

    const ratio = (record.rm - min) / (max - min);
    const y = PAD + innerH - innerH * ratio;

    points.push({ x: x, y: y });
  });

  /* --- 점들을 선으로 잇는다 --- */
  if (points.length >= 2) {
    ctx.strokeStyle = "#ff6b35";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);

    for (let i = 1; i < points.length; i = i + 1) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.stroke();
  }

  /* --- 각 지점에 동그라미를 그린다 --- */
  points.forEach((point) => {
    ctx.beginPath();
    ctx.arc(point.x, point.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#12161c";
    ctx.fill();
    ctx.strokeStyle = "#ff6b35";
    ctx.lineWidth = 3;
    ctx.stroke();
  });

  /* --- 축 숫자와 날짜는 HTML 요소에 적는다 --- */
  axisTop.textContent = `${round1(max)}kg`;
  axisMid.textContent = `${round1((max + min) / 2)}kg`;
  axisBottom.textContent = `${round1(min)}kg`;
  chartFrom.textContent = records[0].date;
  chartTo.textContent = records[records.length - 1].date;
}

/* ---------------------------------------------------------
   7-0. 다음 목표 제안
   점진적 과부하를 이루는 방법은 크게 두 가지이다.
     (1) 같은 횟수로 더 무거운 무게를 든다
     (2) 같은 무게로 더 많이 든다
   두 경우에 각각 추정 1RM 이 얼마가 되는지도 함께 보여 준다.
   --------------------------------------------------------- */
function drawNextGoal(weight, reps) {
  /* (1) 무게 올리기 — 종목별 증량 폭만큼 더한다 */
  const nextWeight = weight + events[currentEvent].step;
  const rmByWeight = estimateAll(nextWeight, reps).average;

  goalWeight.textContent = `${nextWeight}kg × ${reps}회`;
  goalWeightRM.textContent = `성공하면 1RM ${round1(rmByWeight)}kg`;

  /* (2) 횟수 늘리기 — 12회를 넘기면 추정이 부정확해지므로 권하지 않는다 */
  if (reps >= 12) {
    goalReps.textContent = "무게를 올릴 때";
    goalRepsRM.textContent = "12회를 넘겼다면 횟수보다 무게를 올리는 편이 좋아요.";
    return;
  }

  const nextReps = reps + 1;
  const rmByReps = estimateAll(weight, nextReps).average;

  goalReps.textContent = `${weight}kg × ${nextReps}회`;
  goalRepsRM.textContent = `성공하면 1RM ${round1(rmByReps)}kg`;
}

/* ---------------------------------------------------------
   7-1. 저장된 기록 목록 만들기 (07 DOM 활용 / 17 웹 API)
   각 줄 맨 끝에 [삭제] 버튼을 함께 만들어 붙인다.
   --------------------------------------------------------- */
function drawRecordTable() {
  const records = getRecordsOf(currentEvent);

  clearTable(recordBody);

  if (records.length === 0) {
    emptyMsg.textContent = `아직 ${events[currentEvent].name} 기록이 없어요.`;
    return;
  }
  emptyMsg.textContent = "";

  /* 최근 기록이 위로 오도록 거꾸로 훑는다 (03 제어문) */
  for (let i = records.length - 1; i >= 0; i = i - 1) {
    const record = records[i];
    const tr = document.createElement("tr");

    [record.date, `${record.weight}kg`, `${record.reps}회`, `${record.rm}kg`].forEach((text) => {
      const td = document.createElement("td");
      td.textContent = text;
      tr.appendChild(td);
    });

    /* 삭제 버튼이 들어갈 칸 */
    const actionTd = document.createElement("td");
    const delBtn = document.createElement("button");

    delBtn.className = "btn-mini";
    delBtn.textContent = "삭제";
    delBtn.addEventListener("click", () => removeRecord(record));

    actionTd.appendChild(delBtn);
    tr.appendChild(actionTd);
    recordBody.appendChild(tr);
  }
}

/* ---------------------------------------------------------
   7-2. 기록 하나 삭제하기 (10 배열의 splice)
   --------------------------------------------------------- */
function removeRecord(target) {
  const all = loadRecords();

  for (let i = 0; i < all.length; i = i + 1) {
    const one = all[i];

    if (
      one.event === target.event &&
      one.date === target.date &&
      one.weight === target.weight &&
      one.reps === target.reps &&
      one.rm === target.rm
    ) {
      all.splice(i, 1);     // i 번째부터 한 개 삭제
      break;
    }
  }

  saveRecords(all);
  compareWithLastRecord();
  drawRecordTable();
  drawChart();
}

/* ---------------------------------------------------------
   8. 공식별 비교표 생성 (07 DOM 활용하기)
   --------------------------------------------------------- */
function drawFormulaTable(results, average) {
  clearTable(formulaBody);

  formulas.forEach((formula, index) => {
    const value = results[index];
    const diff = value - average;

    /* 평균보다 크면 + 를 붙여 준다 */
    const sign = diff >= 0 ? "+" : "";

    formulaBody.appendChild(
      createRow([formula.name, `${round1(value)}kg`, `${sign}${round1(diff)}kg`])
    );
  });
}

/* ---------------------------------------------------------
   10. 직전 기록과 비교 (17 웹 API)
   저장된 기록 중 같은 종목의 가장 마지막 것과 오늘 값을 견준다.
   --------------------------------------------------------- */
function compareWithLastRecord() {
  const records = getRecordsOf(currentEvent);

  if (records.length === 0) {
    diffValue.textContent = "-";
    diffValue.style.color = "var(--muted)";
    prevRM.textContent = "-";
    prevDate.textContent = "-";
    diffJudge.textContent = "-";
    diffComment.textContent =
      "아직 저장한 기록이 없어요. 위의 [이 기록 저장하기]를 누르면 다음부터 비교해 드릴게요.";
    return;
  }

  const last = records[records.length - 1];
  const diff = currentRM - last.rm;
  const rate = (diff / last.rm) * 100;
  const sign = diff >= 0 ? "+" : "";

  diffValue.textContent = `${sign}${round1(diff)}`;
  prevRM.textContent = `${last.rm}kg`;
  prevDate.textContent = last.date;

  if (rate >= 2) {
    diffJudge.textContent = "성장";
    diffValue.style.color = "var(--ok)";
    diffComment.textContent = "잘 늘고 있어요. 이 속도를 유지하면서 아래 다음 목표에 도전해 보세요.";
  } else if (rate > -1) {
    diffJudge.textContent = "정체";
    diffValue.style.color = "var(--warn)";
    diffComment.textContent = "거의 제자리예요. 잠과 식사를 먼저 챙기고, 한 주는 가볍게 쉬어 가도 좋아요.";
  } else {
    diffJudge.textContent = "감소";
    diffValue.style.color = "var(--bad)";
    diffComment.textContent = "기록이 떨어졌어요. 피로가 쌓였을 수 있으니 무게를 낮춰 회복하는 편이 좋아요.";
  }
}

/* ---------------------------------------------------------
   11. 기록 저장 (17 웹 API)
   --------------------------------------------------------- */
function saveCurrentRecord() {
  const weightText = weightInput.value.trim();
  const repsText = repsInput.value.trim();

  if (validateInput(weightText, repsText) === false) {
    saveMsg.textContent = "";
    return;
  }

  addRecord({
    date: todayText(),
    event: currentEvent,
    weight: Number(weightText),
    reps: Number(repsText),
    rm: currentRM
  });

  saveMsg.textContent = `저장했어요. ${todayText()} ${events[currentEvent].name} 1RM ${currentRM}kg`;

  /* 방금 저장한 기록이 곧 직전 기록이 되므로 비교·목록·그래프를 다시 그린다 */
  compareWithLastRecord();
  drawRecordTable();
  drawChart();
}

/* ---------------------------------------------------------
   11-1. 이 종목 기록 전체 삭제 (17 웹 API)
   --------------------------------------------------------- */
clearAllBtn.addEventListener("click", () => {
  const all = loadRecords();
  const kept = [];

  /* 지금 보고 있는 종목이 아닌 기록만 남긴다 */
  all.forEach((record) => {
    if (record.event !== currentEvent) {
      kept.push(record);
    }
  });

  saveRecords(kept);
  saveMsg.textContent = `${events[currentEvent].name} 기록을 모두 지웠어요.`;
  compareWithLastRecord();
  drawRecordTable();
  drawChart();
});

/* ---------------------------------------------------------
   12. 이벤트 연결 및 첫 실행
   --------------------------------------------------------- */
calcBtn.addEventListener("click", calculate);
saveBtn.addEventListener("click", saveCurrentRecord);

/* 입력을 바꾸는 즉시 다시 계산해 준다 */
weightInput.addEventListener("input", () => {
  saveMsg.textContent = "";
  calculate();
});
repsInput.addEventListener("input", () => {
  saveMsg.textContent = "";
  calculate();
});

calculate();      // 페이지가 열리자마자 기본값으로 한 번 계산해 둔다
