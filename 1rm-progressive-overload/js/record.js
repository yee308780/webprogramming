/* =========================================================
   record.js - 저장된 기록 목록과 1RM 추이 그래프
   담당 기능 : (1) 종목별 기록 목록을 표로 보여 주기
               (2) 기록 하나씩 삭제 / 전체 삭제
               (3) 캔버스에 1RM 변화 추이를 선그래프로 그리기
   사용 강의 : 05 DOM / 06 이벤트 / 07 DOM 활용 / 08 내장 객체
               10 문자열과 배열 / 11 배열과 객체
               14 캔버스 / 17 웹 API
   ========================================================= */

const eventNames = {
  squat: "스쿼트",
  bench: "벤치프레스",
  deadlift: "데드리프트",
  ohp: "오버헤드프레스"
};

let viewEvent = "squat";    // 지금 보고 있는 종목

/* ---------------------------------------------------------
   1. 화면 요소 찾아 두기
   --------------------------------------------------------- */
const recordBody = document.querySelector("#recordBody");
const emptyMsg = document.querySelector("#emptyMsg");
const clearAllBtn = document.querySelector("#clearAllBtn");

const countStat = document.querySelector("#countStat");
const bestStat = document.querySelector("#bestStat");
const growthStat = document.querySelector("#growthStat");

const chart = document.querySelector("#chart");
const ctx = chart.getContext("2d");          // 14 캔버스
const axisTop = document.querySelector("#axisTop");
const axisMid = document.querySelector("#axisMid");
const axisBottom = document.querySelector("#axisBottom");
const chartFrom = document.querySelector("#chartFrom");
const chartTo = document.querySelector("#chartTo");

const recordTabs = document.querySelectorAll(".tab");

/* 그래프 여백 (축 글자는 HTML 로 표시하므로 캔버스에는 선만 그린다) */
const PAD = 24;

/* ---------------------------------------------------------
   2. 종목 선택 탭 (06 이벤트)
   --------------------------------------------------------- */
recordTabs.forEach((tab) => {
  tab.addEventListener("click", (e) => {
    recordTabs.forEach((other) => other.classList.remove("active"));
    e.target.classList.add("active");

    viewEvent = e.target.id.split("-")[1];
    render();
  });
});

/* ---------------------------------------------------------
   3. 기록 목록 표 만들기 (07 DOM 활용하기)
   각 줄 맨 끝에 [삭제] 버튼을 함께 만들어 붙인다.
   --------------------------------------------------------- */
function drawRecordTable(records) {
  clearTable(recordBody);

  /* 최근 기록이 위로 오도록 거꾸로 훑는다 (03 제어문) */
  for (let i = records.length - 1; i >= 0; i = i - 1) {
    const record = records[i];

    const tr = document.createElement("tr");

    const cells = [
      record.date,
      `${record.weight}kg`,
      `${record.reps}회`,
      `${record.rm}kg`
    ];

    cells.forEach((text) => {
      const td = document.createElement("td");
      td.textContent = text;
      tr.appendChild(td);
    });

    /* 삭제 버튼이 들어갈 칸 */
    const actionTd = document.createElement("td");
    const delBtn = document.createElement("button");

    delBtn.className = "btn-mini";
    delBtn.textContent = "삭제";
    delBtn.addEventListener("click", () => {
      removeRecord(record);
    });

    actionTd.appendChild(delBtn);
    tr.appendChild(actionTd);

    recordBody.appendChild(tr);
  }
}

/* ---------------------------------------------------------
   4. 기록 하나 삭제하기 (17 웹 API)
   날짜·무게·횟수가 모두 같은 기록을 찾아 하나만 지운다. (10 splice)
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
  render();
}

/* ---------------------------------------------------------
   5. 요약 숫자 채우기
   --------------------------------------------------------- */
function drawSummary(records) {
  if (records.length === 0) {
    countStat.textContent = "-";
    bestStat.textContent = "-";
    growthStat.textContent = "-";
    return;
  }

  /* 최고 기록 찾기 */
  let best = records[0].rm;
  records.forEach((record) => {
    if (record.rm > best) {
      best = record.rm;
    }
  });

  const first = records[0].rm;
  const last = records[records.length - 1].rm;
  const growth = last - first;
  const sign = growth >= 0 ? "+" : "";

  countStat.textContent = `${records.length}회`;
  bestStat.textContent = `${best}kg`;
  growthStat.textContent = `${sign}${round1(growth)}kg`;
}

/* ---------------------------------------------------------
   6. 캔버스에 추이 그래프 그리기 (14 캔버스)
   강의에서 다룬 메서드만 사용한다.
   clearRect / beginPath / moveTo / lineTo / stroke / arc / fill
   글자를 그리는 기능은 수업에서 다루지 않았으므로,
   축 숫자와 날짜는 캔버스 밖 HTML 요소에 표시한다.
   --------------------------------------------------------- */
function drawChart(records) {
  /* 이전에 그린 내용을 지운다 */
  ctx.clearRect(0, 0, chart.width, chart.height);

  if (records.length === 0) {
    axisTop.textContent = "-";
    axisMid.textContent = "-";
    axisBottom.textContent = "-";
    chartFrom.textContent = "";
    chartTo.textContent = "";
    return;
  }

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

  /* 값이 하나뿐이거나 모두 같으면 위아래로 여유를 준다 */
  if (max - min < 5) {
    min = min - 5;
    max = max + 5;
  }

  const width = chart.width;
  const height = chart.height;
  const innerW = width - PAD * 2;
  const innerH = height - PAD * 2;

  /* --- 가로 눈금선 3줄 --- */
  ctx.strokeStyle = "#2e3845";
  ctx.lineWidth = 1;

  for (let i = 0; i <= 2; i = i + 1) {
    const y = PAD + (innerH / 2) * i;

    ctx.beginPath();
    ctx.moveTo(PAD, y);
    ctx.lineTo(width - PAD, y);
    ctx.stroke();
  }

  /* --- 점의 좌표를 미리 계산해 둔다 (11 배열과 객체) --- */
  const points = [];

  records.forEach((record, index) => {
    let x;

    if (records.length === 1) {
      x = PAD + innerW / 2;          // 점이 하나면 가운데에 찍는다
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
   7. 화면 전체 다시 그리기
   --------------------------------------------------------- */
function render() {
  const records = getRecordsOf(viewEvent);

  if (records.length === 0) {
    emptyMsg.textContent = `${eventNames[viewEvent]} 기록이 아직 없습니다. [측정] 화면에서 기록을 저장해 보세요.`;
  } else {
    emptyMsg.textContent = "";
  }

  drawRecordTable(records);
  drawSummary(records);
  drawChart(records);
}

/* ---------------------------------------------------------
   8. 전체 삭제
   --------------------------------------------------------- */
clearAllBtn.addEventListener("click", () => {
  const all = loadRecords();
  const kept = [];

  /* 지금 보고 있는 종목이 아닌 기록만 남긴다 */
  all.forEach((record) => {
    if (record.event !== viewEvent) {
      kept.push(record);
    }
  });

  saveRecords(kept);
  render();
});

/* ---------------------------------------------------------
   9. 첫 실행
   --------------------------------------------------------- */
render();
