/* =========================================================
   main.js - 1RM(1회 최대 반복 중량) 측정과 기록 저장
   담당 기능 : (1) 종목 선택 탭 전환
               (2) 무게와 반복 수로 1RM 추정 (공식 네 가지의 평균)
               (3) 직전 기록과 비교해 발전 여부 판정
               (4) 다음에 도전할 무게와 횟수 제안
               (5) 기록 저장·목록·삭제와 추이 그래프

   기록은 서버에 저장한다. 서버를 부르는 함수는 api.js 에 있다.
   ========================================================= */

/* ---------------------------------------------------------
   1. 데이터 정의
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
   표준으로 알려진 공식은 일곱 가지인데, 그중 사칙연산만으로 계산되는
   아래 네 가지를 골라 평균을 낸다. 일곱 개를 모두 평균 낸 값과 비교해도
   차이는 최대 1.52%(2.3kg)라, 2.5kg 단위로 반올림하는 훈련 중량에는
   영향이 없다. */
const formulas = [
  { name: "Epley", calc: (w, r) => w * (1 + r / 30) },
  { name: "Brzycki", calc: (w, r) => (w * 36) / (37 - r) },
  { name: "O'Conner", calc: (w, r) => w * (1 + r / 40) },
  { name: "Lander", calc: (w, r) => (100 * w) / (101.3 - 2.67123 * r) }
];

/* ---------------------------------------------------------
   2. 화면 요소 찾아 두기
   --------------------------------------------------------- */
const weightInput = document.querySelector("#weight");
const repsInput = document.querySelector("#reps");
const dateInput = document.querySelector("#workoutDate");
const inputError = document.querySelector("#inputError");
const calcBtn = document.querySelector("#calcBtn");
const saveBtn = document.querySelector("#saveBtn");
const saveMsg = document.querySelector("#saveMsg");

const rmValue = document.querySelector("#rmValue");

/* 다음 목표 제안 영역 */
const goalWeight = document.querySelector("#goalWeight");
const goalWeightRM = document.querySelector("#goalWeightRM");
const goalReps = document.querySelector("#goalReps");
const goalRepsRM = document.querySelector("#goalRepsRM");

/* 1RM 추이 그래프 영역 */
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

/* 마지막으로 계산한 결과를 저장 버튼과 종목 탭에서 다시 쓰기 위해 보관해 둔다 */
let currentRM = 0;
let lastWeight = 0;
let lastReps = 0;

/* 서버에서 받아 온 "지금 종목"의 기록.
   표·그래프·비교가 모두 이 배열 하나를 보고 그린다. */
let currentRecords = [];

/* 그래프에 찍은 점의 좌표. 마우스를 올렸을 때 어느 기록인지 찾는 데 쓴다. */
let chartPoints = [];

/* 비교 기준이 되는 직전 기록.
   저장한 뒤에는 방금 넣은 기록이 목록 끝에 오므로, 그것과 비교하면
   차이가 항상 0 이 된다. 그래서 저장 전의 마지막 기록을 따로 들고 있는다. */
let compareTarget = null;

/* [계산하기] 를 한 번이라도 눌렀는지.
   누르기 전에는 비교할 "지금 값" 이 없으므로 판정을 띄우지 않는다. */
let hasCalculated = false;

/* 로그인하지 않았으면 이 화면을 쓸 수 없다 */
requireLogin();

/* ---------------------------------------------------------
   2-1. 날짜 칸 준비
   기본값은 오늘로 두고, 오늘보다 뒤는 고를 수 없게 한다.
   아직 하지 않은 운동을 미리 기록할 수는 없기 때문이다.
   --------------------------------------------------------- */
dateInput.value = todayText();
dateInput.max = todayText();

/* 고른 날짜를 돌려준다. 비어 있으면 오늘로 본다. */
function pickedDate() {
  if (dateInput.value === "") {
    return todayText();
  }
  return dateInput.value;
}

/* ---------------------------------------------------------
   3. 종목 선택 탭
   버튼의 id 가 "tab-squat" 모양이므로 "-" 로 잘라 종목을 얻는다.
   --------------------------------------------------------- */
/* 종목을 바꾸면 응답이 엇갈려 다른 종목의 기록이 그려질 수 있다.
   요청마다 번호를 매겨, 가장 마지막 요청의 응답만 화면에 반영한다. */
let requestSeq = 0;

tabs.forEach((tab) => {
  tab.addEventListener("click", (e) => {
    tabs.forEach((other) => other.classList.remove("active"));
    e.target.classList.add("active");

    currentEvent = e.target.id.split("-")[1];
    saveMsg.textContent = "";

    /* 세고 있던 숫자를 먼저 멈춘다. 멈추지 않으면 지운 자리에
       앞 종목의 1RM 이 다시 써진다. */
    stopCount(rmValue);
    rmValue.textContent = "-";

    /* 방금 계산한 1RM 은 앞 종목의 값이다.
       그대로 두면 벤치프레스를 한 적도 없는데 늘었다고 나오므로 지운다. */
    currentRM = 0;
    hasCalculated = false;

    clearNextGoal();
    refreshRecordViews();
  });
});

/* ---------------------------------------------------------
   4. 입력값 검사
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

  /* 서버는 정수만 받으므로 화면에서도 같은 기준으로 거른다.
     그렇지 않으면 5.5회로 계산은 되는데 저장할 때만 거부당한다. */
  if (reps !== Math.round(reps)) {
    inputError.textContent = "반복 횟수는 1, 2, 3 처럼 정수로 입력해 주세요.";
    return false;
  }

  inputError.textContent = "";
  return true;
}

/* ---------------------------------------------------------
   5. 네 가지 공식으로 계산한 값의 평균을 돌려준다
   --------------------------------------------------------- */
function estimateRM(weight, reps) {
  let sum = 0;

  formulas.forEach((formula) => {
    /* 1회를 들었다면 그 무게가 곧 1RM 이다.
       공식에 그대로 넣으면 실제보다 크게 나오므로 따로 처리한다. */
    if (reps === 1) {
      sum = sum + weight;
    } else {
      sum = sum + formula.calc(weight, reps);
    }
  });

  return sum / formulas.length;
}

/* ---------------------------------------------------------
   7. 핵심 계산
   [계산하기] 를 눌렀을 때만 실행한다.
   입력하는 도중에 숫자가 계속 바뀌면 버튼을 누를 이유가 없어지고,
   잘못 누른 값까지 결과로 보이기 때문이다.
   올바르게 계산했으면 true 를 돌려준다.
   --------------------------------------------------------- */
function calculate() {
  const weightText = weightInput.value.trim();
  const repsText = repsInput.value.trim();

  if (validateInput(weightText, repsText) === false) {
    return false;     // 입력이 잘못되었으면 계산하지 않는다
  }

  /* 계산에 쓴 값을 기억해 둔다.
     종목 탭을 바꿀 때 다시 쓰기 위해서다. */
  lastWeight = Number(weightText);
  lastReps = Number(repsText);

  currentRM = round1(estimateRM(lastWeight, lastReps));
  hasCalculated = true;

  /* --- 큰 숫자로 결과 표시 ---
     한 번에 바꾸지 않고 세어 올려, 값이 얼마나 달라졌는지 눈에 보이게 한다. */
  countTo(rmValue, currentRM, 1);

  drawNextGoal(lastWeight, lastReps);

  /* 비교 기준은 받아 둔 기록 중 가장 최근 날짜의 것으로 맞춘다.
     저장한 뒤 다시 계산하면 방금 저장한 기록과 비교하게 되고,
     기록이 없던 종목도 첫 저장 다음 계산부터 비교된다. */
  if (currentRecords.length > 0) {
    compareTarget = currentRecords[currentRecords.length - 1];
  }

  /* 기록 목록은 이미 받아 두었으므로 판정만 다시 그린다.
     여기서 서버를 다시 부르면 저장 요청과 응답 순서가 엉킨다. */
  compareWithLastRecord();
  return true;
}

/* ---------------------------------------------------------
   7-0. 기록과 관련된 부분만 다시 그린다
   저장·삭제·종목 변경처럼 입력값과 상관없이 바뀌는 경우에 쓴다.
   --------------------------------------------------------- */
/* keepTarget 이 true 면 비교 기준을 그대로 둔다.
   방금 저장한 기록이 비교 기준이 되어 버리는 것을 막기 위해서다. */
async function refreshRecordViews(keepTarget) {
  requestSeq = requestSeq + 1;
  const mySeq = requestSeq;
  const askedEvent = currentEvent;

  const result = await fetchRecords(askedEvent);

  /* 그 사이 종목을 바꿨거나 더 나중 요청이 있었으면 이 응답은 버린다 */
  if (mySeq !== requestSeq || askedEvent !== currentEvent) {
    return;
  }

  if (result.ok !== true) {
    showToast(result.message, "bad");
    return;
  }

  currentRecords = result.records;

  if (keepTarget !== true) {
    if (currentRecords.length === 0) {
      compareTarget = null;
    } else {
      compareTarget = currentRecords[currentRecords.length - 1];
    }
  }

  compareWithLastRecord();
  drawRecordTable();
  drawChart();
}

/* ---------------------------------------------------------
   6-1. 1RM 추이 그래프 그리기 (캔버스)
   캔버스에는 선과 점만 그리고, 세로축 숫자와 날짜는 바깥의 HTML 요소에
   적는다. 글자 크기나 색을 고칠 때 그리는 코드를 건드리지 않아도 된다.
   --------------------------------------------------------- */
/* "2026-11-10" 을 날짜 수로 바꾼다.
   두 날짜가 며칠 떨어져 있는지 빼서 구하기 위해서다. */
function dayNumber(text) {
  return new Date(`${text}T00:00:00Z`).getTime() / (1000 * 60 * 60 * 24);
}

/* 가로 위치가 거의 같은 점들을 찾아 좌우로 조금씩 벌린다 */
function spreadSameDay(points) {
  let start = 0;

  for (let i = 1; i <= points.length; i = i + 1) {
    const sameAsBefore = i < points.length && Math.abs(points[i].x - points[start].x) < 1;

    if (sameAsBefore === true) {
      continue;
    }

    const count = i - start;

    if (count > 1) {
      /* 겹친 개수만큼 가운데를 기준으로 좌우에 늘어놓는다 */
      const gap = 9;
      const left = points[start].x - (gap * (count - 1)) / 2;

      for (let k = 0; k < count; k = k + 1) {
        points[start + k].x = left + gap * k;
      }
    }
    start = i;
  }
}

function drawChart() {
  const records = currentRecords;

  /* 이전에 그린 내용을 모두 지운다 */
  ctx.clearRect(0, 0, chart.width, chart.height);

  if (records.length === 0) {
    /* 점 목록을 비우지 않으면 지워진 기록 자리에 마우스를 올렸을 때
       없는 기록을 찾으려다 오류가 난다. 그리던 선도 함께 멈춘다. */
    chartPoints = [];
    chartTip.classList.remove("show");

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

  /* --- 가로 위치는 날짜 간격대로 정한다 ---
     순서대로 같은 간격을 주면 하루 뒤에 한 기록과 한 달 뒤에 한 기록이
     같은 폭으로 그려져, 날짜에 따른 변화를 읽을 수 없다.
     첫 기록과 마지막 기록 사이를 날짜 비율로 나눈다. */
  const firstDay = dayNumber(records[0].date);
  const lastDay = dayNumber(records[records.length - 1].date);
  const spanDays = lastDay - firstDay;

  const points = [];

  records.forEach((record, index) => {
    let x;

    if (records.length === 1) {
      x = PAD + innerW / 2;        // 점이 하나면 가운데에 찍는다
    } else if (spanDays === 0) {
      /* 모두 같은 날이면 날짜로는 나눌 수 없으므로 고르게 벌린다 */
      x = PAD + (innerW / (records.length - 1)) * index;
    } else {
      x = PAD + innerW * ((dayNumber(record.date) - firstDay) / spanDays);
    }

    const ratio = (record.rm - min) / (max - min);
    const y = PAD + innerH - innerH * ratio;

    points.push({ x: x, y: y });
  });

  /* 같은 날 기록이 여러 개면 점이 완전히 겹쳐 하나처럼 보인다.
     겹친 것들만 조금씩 옆으로 밀어 둔다. */
  spreadSameDay(points);

  /* 마우스를 올렸을 때 어느 점인지 찾기 위해 좌표를 보관해 둔다 */
  chartPoints = points;

  /* --- 선과 점을 왼쪽부터 차례로 그린다 ---
     한 번에 다 그리면 결과만 보이지만, 왼쪽부터 뻗어 나가면
     기록이 어느 방향으로 움직였는지가 눈에 들어온다. */
  drawChartLines(points, 0);

  /* --- 축 숫자와 날짜는 HTML 요소에 적는다 --- */
  axisTop.textContent = `${round1(max)}kg`;
  axisMid.textContent = `${round1((max + min) / 2)}kg`;
  axisBottom.textContent = `${round1(min)}kg`;
  chartFrom.textContent = records[0].date;
  chartTo.textContent = records[records.length - 1].date;
}

/* ---------------------------------------------------------
   6-2. 선과 점을 한 구간씩 그린다
   step 번째 점까지 그리고, 조금 뒤에 자기 자신을 다시 부른다.
   --------------------------------------------------------- */
function drawChartLines(points, step) {
  /* 그리는 도중에 종목을 바꾸면 옛 그림이 이어지지 않도록 멈춘다 */
  if (points !== chartPoints) {
    return;
  }

  /* 선 */
  if (step >= 1) {
    ctx.strokeStyle = "#ff6b35";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);

    for (let i = 1; i <= step; i = i + 1) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.stroke();
  }

  /* 점 */
  for (let i = 0; i <= step; i = i + 1) {
    ctx.beginPath();
    ctx.arc(points[i].x, points[i].y, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#12161c";
    ctx.fill();
    ctx.strokeStyle = "#ff6b35";
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  if (step < points.length - 1) {
    setTimeout(() => drawChartLines(points, step + 1), 140);
  }
}

/* ---------------------------------------------------------
   6-3. 그래프 위에 마우스를 올리면 그날 기록을 보여 준다
   캔버스는 그림일 뿐이라 점마다 설명을 붙일 수 없다.
   그래서 마우스 위치와 각 점의 거리를 재어 가장 가까운 점을 찾는다.
   --------------------------------------------------------- */
const chartTip = document.querySelector("#chartTip");

chart.addEventListener("mousemove", (e) => {
  if (chartPoints.length === 0) {
    return;
  }

  /* 캔버스는 화면 폭에 맞춰 줄어들 수 있으므로,
     실제 그림 좌표로 바꾸어 비교한다. */
  const box = chart.getBoundingClientRect();
  const scale = chart.width / box.width;
  const mx = (e.clientX - box.left) * scale;
  const my = (e.clientY - box.top) * scale;

  let nearest = -1;
  let best = 9999;

  chartPoints.forEach((point, index) => {
    const dx = point.x - mx;
    const dy = point.y - my;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < best) {
      best = dist;
      nearest = index;
    }
  });

  /* 점에서 멀면 숨긴다 */
  if (best > 28 || nearest === -1) {
    chartTip.classList.remove("show");
    return;
  }

  const record = currentRecords[nearest];
  const point = chartPoints[nearest];

  chartTip.innerHTML =
    `<b>${record.rm}kg</b>` +
    `<span>${record.date}</span>` +
    `<span>${record.weight}kg × ${record.reps}회</span>`;

  /* 말풍선의 위치 기준은 캔버스가 아니라 축 숫자까지 포함한 바깥 영역이다.
     그래서 그 둘의 간격만큼 더해 주어야 점 바로 위에 뜬다. */
  const wrapBox = chart.parentElement.getBoundingClientRect();
  const offsetX = box.left - wrapBox.left;
  const offsetY = box.top - wrapBox.top;

  chartTip.style.left = `${offsetX + point.x / scale}px`;
  chartTip.style.top = `${offsetY + point.y / scale}px`;
  chartTip.classList.add("show");
});

chart.addEventListener("mouseleave", () => {
  chartTip.classList.remove("show");
});

/* ---------------------------------------------------------
   7-0. 다음 목표 제안
   점진적 과부하를 이루는 방법은 크게 두 가지이다.
     (1) 같은 횟수로 더 무거운 무게를 든다
     (2) 같은 무게로 더 많이 든다
   두 경우에 각각 추정 1RM 이 얼마가 되는지도 함께 보여 준다.
   --------------------------------------------------------- */
/* 아직 계산하지 않았을 때는 제안할 것이 없으므로 비워 둔다.
   그대로 두면 "2.5kg × 0회" 처럼 뜻이 없는 값이 나온다. */
function clearNextGoal() {
  goalWeight.textContent = "-";
  goalWeightRM.textContent = "계산하기를 누르면 제안해 드려요.";
  goalReps.textContent = "-";
  goalRepsRM.textContent = "";
}

function drawNextGoal(weight, reps) {
  /* (1) 무게 올리기 — 종목별 증량 폭만큼 더한다 */
  const nextWeight = weight + events[currentEvent].step;
  const rmByWeight = estimateRM(nextWeight, reps);

  goalWeight.textContent = `${nextWeight}kg × ${reps}회`;
  goalWeightRM.textContent = `성공하면 1RM ${round1(rmByWeight)}kg`;

  /* (2) 횟수 늘리기 — 12회를 넘기면 추정이 부정확해지므로 권하지 않는다 */
  if (reps >= 12) {
    goalReps.textContent = "무게를 올릴 때";
    goalRepsRM.textContent = "12회를 넘겼다면 횟수보다 무게를 올리는 편이 좋아요.";
    return;
  }

  const nextReps = reps + 1;
  const rmByReps = estimateRM(weight, nextReps);

  goalReps.textContent = `${weight}kg × ${nextReps}회`;
  goalRepsRM.textContent = `성공하면 1RM ${round1(rmByReps)}kg`;
}

/* ---------------------------------------------------------
   7-1. 저장된 기록 목록 만들기
   각 줄 맨 끝에 [삭제] 버튼을 함께 만들어 붙인다.
   --------------------------------------------------------- */
function drawRecordTable() {
  const records = currentRecords;

  clearTable(recordBody);

  if (records.length === 0) {
    emptyMsg.innerHTML =
      `<div class="empty">` +
      `<span class="mark">📋</span>` +
      `<p>아직 ${events[currentEvent].name} 기록이 없어요.<br>` +
      `위에서 무게와 횟수를 넣고 [이 기록 저장하기]를 눌러 보세요.</p>` +
      `</div>`;
    return;
  }
  emptyMsg.innerHTML = "";

  /* 최근 기록이 위로 오도록 거꾸로 훑는다 */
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

    /* 연타하면 같은 기록에 삭제 요청이 두 번 가서,
       두 번째가 "기록을 찾지 못했습니다" 오류로 돌아온다. */
    delBtn.addEventListener("click", () => {
      delBtn.disabled = true;
      removeRecord(record);
    });

    actionTd.appendChild(delBtn);
    tr.appendChild(actionTd);
    recordBody.appendChild(tr);
  }
}

/* ---------------------------------------------------------
   7-2. 기록 하나 삭제하기
   서버에 지워 달라고 요청한 뒤 화면을 다시 그린다.
   --------------------------------------------------------- */
async function removeRecord(target) {
  const result = await deleteRecord(target.id);

  if (result.ok !== true) {
    showToast(result.message, "bad");
    return;
  }

  showToast("기록을 지웠어요.");
  await refreshRecordViews();
}

/* ---------------------------------------------------------
   10. 직전 기록과 비교
   저장된 기록 중 같은 종목의 가장 마지막 것과 오늘 값을 견준다.
   --------------------------------------------------------- */
function compareWithLastRecord() {
  /* 비교할 수 없는 두 경우를 먼저 처리한다 */
  function showBlank(message) {
    diffValue.textContent = "-";
    diffValue.style.color = "var(--muted)";
    prevRM.textContent = "-";
    prevDate.textContent = "-";
    diffJudge.textContent = "-";
    diffJudge.className = "";
    diffComment.textContent = message;
  }

  if (compareTarget === null) {
    showBlank(`아직 ${events[currentEvent].name} 기록이 없어요. 위의 [이 기록 저장하기]를 누르면 다음부터 비교해 드릴게요.`);
    return;
  }

  /* 계산하기를 누르기 전에는 비교할 "지금 값" 이 없다.
     종목 탭을 바꾼 직후에도 마찬가지다. */
  if (hasCalculated === false) {
    showBlank(`무게와 횟수를 넣고 [계산하기] 를 누르면 ${events[currentEvent].name} 직전 기록과 비교해 드려요.`);
    return;
  }

  const last = compareTarget;
  const diff = currentRM - last.rm;
  const rate = (diff / last.rm) * 100;
  const sign = diff >= 0 ? "+" : "";

  diffValue.textContent = `${sign}${round1(diff)}`;
  prevRM.textContent = `${last.rm}kg`;
  prevDate.textContent = last.date;

  diffJudge.className = "";

  if (rate >= 2) {
    diffJudge.textContent = "성장";
    diffJudge.className = "delta up";
    diffValue.style.color = "var(--ok)";
    diffComment.textContent = "잘 늘고 있어요. 이 속도를 유지하면서 아래 다음 목표에 도전해 보세요.";
  } else if (rate > -1) {
    diffJudge.textContent = "정체";
    diffJudge.className = "delta same";
    diffValue.style.color = "var(--warn)";
    diffComment.textContent = "거의 제자리예요. 잠과 식사를 먼저 챙기고, 한 주는 가볍게 쉬어 가도 좋아요.";
  } else {
    diffJudge.textContent = "감소";
    diffJudge.className = "delta down";
    diffValue.style.color = "var(--bad)";
    diffComment.textContent = "기록이 떨어졌어요. 피로가 쌓였을 수 있으니 무게를 낮춰 회복하는 편이 좋아요.";
  }
}

/* ---------------------------------------------------------
   11. 기록 저장
   서버에 보내고, 성공하면 화면을 다시 그린다.
   --------------------------------------------------------- */
async function saveCurrentRecord() {
  /* 입력칸을 고치고 [계산하기] 를 누르지 않은 채 저장하면
     화면의 1RM 과 저장되는 값이 어긋난다.
     그래서 저장하기 전에 먼저 계산부터 한 번 한다. */
  if (calculate() === false) {
    saveMsg.textContent = "";
    return;
  }

  /* 날짜를 지우거나 앞날로 바꿔 두었을 수 있으므로 저장 직전에 확인한다 */
  if (dateInput.value === "") {
    inputError.textContent = "운동한 날을 골라 주세요.";
    saveMsg.textContent = "";
    return;
  }
  if (dateInput.value > todayText()) {
    inputError.textContent = "앞으로 올 날짜는 고를 수 없어요.";
    saveMsg.textContent = "";
    return;
  }

  /* 저장을 누른 시점의 종목과 값을 붙잡아 둔다 */
  const asked = currentEvent;
  const askedRM = currentRM;
  const askedDate = pickedDate();

  saveBtn.disabled = true;

  const result = await createRecord({
    lift: asked,
    date: askedDate,
    weight: lastWeight,
    reps: lastReps,
    rm: askedRM
  });

  saveBtn.disabled = false;

  if (result.ok !== true) {
    saveMsg.textContent = "";
    showToast(result.message, "bad");
    return;
  }

  saveMsg.textContent = `저장했어요. ${askedDate} ${events[asked].name} 1RM ${askedRM}kg`;
  showToast(`${events[asked].name} 1RM ${askedRM}kg 저장 완료`, "ok");

  /* 목록과 그래프는 새 기록을 넣어 다시 그리되, 비교 기준은 그대로 둔다.
     방금 저장한 기록을 기준으로 삼으면 차이가 늘 0 이 되기 때문이다. */
  await refreshRecordViews(true);
}

/* ---------------------------------------------------------
   11-1. 이 종목 기록 전체 삭제
   --------------------------------------------------------- */
clearAllBtn.addEventListener("click", async () => {
  if (currentRecords.length === 0) {
    showToast("지울 기록이 없어요.");
    return;
  }

  /* 요청을 보낸 종목을 붙잡아 둔다. 응답을 기다리는 사이 탭을 바꾸면
     실제로 지운 종목과 다른 이름이 안내에 나오기 때문이다. */
  const asked = currentEvent;

  clearAllBtn.disabled = true;
  const result = await deleteRecordsOf(asked);
  clearAllBtn.disabled = false;

  if (result.ok !== true) {
    showToast(result.message, "bad");
    return;
  }

  saveMsg.textContent = `${events[asked].name} 기록을 모두 지웠어요.`;
  showToast(`${events[asked].name} 기록을 모두 지웠어요.`);
  await refreshRecordViews();
});

/* ---------------------------------------------------------
   12. 이벤트 연결 및 첫 실행
   --------------------------------------------------------- */
calcBtn.addEventListener("click", calculate);
saveBtn.addEventListener("click", saveCurrentRecord);

/* 입력을 고치는 동안에는 결과를 바꾸지 않는다.
   [계산하기] 를 눌러야 반영되므로, 앞서 띄운 안내 문구만 지워 준다. */
weightInput.addEventListener("input", () => {
  saveMsg.textContent = "";
  inputError.textContent = "";
});
repsInput.addEventListener("input", () => {
  saveMsg.textContent = "";
  inputError.textContent = "";
});
dateInput.addEventListener("change", () => {
  saveMsg.textContent = "";
  inputError.textContent = "";
});

/* 페이지를 열면 저장된 기록과 그래프만 먼저 보여 준다.
   기본값으로 미리 계산해 버리면, 아무것도 누르지 않았는데
   "기록이 떨어졌어요" 같은 판정부터 뜨기 때문이다. */
clearNextGoal();
refreshRecordViews();
