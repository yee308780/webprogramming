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

/* 종목별 정보 */
const events = {
  squat: { name: "스쿼트", tip: "하체 종목은 보통 한 번에 5kg씩 올립니다." },
  bench: { name: "벤치프레스", tip: "상체 종목은 2.5kg씩 올리는 편이 안전합니다." },
  deadlift: { name: "데드리프트", tip: "가장 무거운 종목이라 피로가 크게 쌓입니다." },
  ohp: { name: "오버헤드프레스", tip: "증량이 가장 더딘 종목입니다. 1.25kg씩도 씁니다." }
};

let currentEvent = "squat";   // 지금 선택된 종목

/* 1RM 추정 공식.
   거듭제곱이 필요한 공식(Lombardi)은 수업에서 다루지 않은
   Math.pow() 가 필요하므로 제외하고, 사칙연산만 쓰는 네 가지를 쓴다. */
const formulas = [
  { name: "Epley", text: "w × (1 + r ÷ 30)", calc: (w, r) => w * (1 + r / 30) },
  { name: "Brzycki", text: "w × 36 ÷ (37 − r)", calc: (w, r) => (w * 36) / (37 - r) },
  { name: "O'Conner", text: "w × (1 + r ÷ 40)", calc: (w, r) => w * (1 + r / 40) },
  { name: "Lander", text: "100w ÷ (101.3 − 2.67123r)", calc: (w, r) => (100 * w) / (101.3 - 2.67123 * r) }
];

/* 강도표: 강도(%)와 그 강도에서 보통 가능한 반복 수 */
const intensityTable = [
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
   2. 화면 요소 찾아 두기 (05)
   --------------------------------------------------------- */
const weightInput = document.querySelector("#weight");
const repsInput = document.querySelector("#reps");
const inputError = document.querySelector("#inputError");
const calcBtn = document.querySelector("#calcBtn");
const saveBtn = document.querySelector("#saveBtn");
const saveMsg = document.querySelector("#saveMsg");
const eventHint = document.querySelector("#eventHint");

const rmValue = document.querySelector("#rmValue");
const statPercent = document.querySelector("#statPercent");
const statVolume = document.querySelector("#statVolume");
const statTrust = document.querySelector("#statTrust");

const formulaBody = document.querySelector("#formulaBody");
const intensityBody = document.querySelector("#intensityBody");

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
    showEventHint();
    calculate();
  });
});

function showEventHint() {
  eventHint.textContent = `${events[currentEvent].name} · ${events[currentEvent].tip}`;
}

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
   5. 추정 신뢰도와 훈련 목적 (03 제어문)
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
   6. 공식 네 가지를 모두 계산한다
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

  /* --- 요약 숫자 세 개 --- */
  statPercent.textContent = `${Math.round((weight / average) * 100)}%`;
  statVolume.textContent = `${Math.round(weight * reps)}kg`;
  statTrust.textContent = getTrustLevel(reps);

  drawFormulaTable(estimate.list, average);
  drawIntensityTable(average);
  compareWithLastRecord();
  drawRecordTable();
}

/* ---------------------------------------------------------
   7-1. 저장된 기록 목록 만들기 (07 DOM 활용 / 17 웹 API)
   각 줄 맨 끝에 [삭제] 버튼을 함께 만들어 붙인다.
   --------------------------------------------------------- */
function drawRecordTable() {
  const records = getRecordsOf(currentEvent);

  clearTable(recordBody);

  if (records.length === 0) {
    emptyMsg.textContent = `${events[currentEvent].name} 기록이 아직 없습니다.`;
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
      createRow([formula.name, formula.text, `${round1(value)}kg`, `${sign}${round1(diff)}kg`])
    );
  });
}

/* ---------------------------------------------------------
   9. 강도별 중량표 생성
   --------------------------------------------------------- */
function drawIntensityTable(oneRM) {
  clearTable(intensityBody);

  intensityTable.forEach((row) => {
    const load = roundToPlate((oneRM * row.percent) / 100);

    intensityBody.appendChild(
      createRow([`${row.percent}%`, `${load}kg`, `${row.reps}회`, getPurpose(row.percent)])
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
      "저장된 기록이 없습니다. 아래 [이 기록 저장하기]를 누르면 다음부터 비교해 드립니다.";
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
    diffComment.textContent = "잘 늘고 있습니다. 지금 속도를 유지하면서 다음 주 목표를 세워 보세요.";
  } else if (rate > -1) {
    diffJudge.textContent = "정체";
    diffValue.style.color = "var(--warn)";
    diffComment.textContent = "거의 제자리입니다. 수면·식사·회복을 점검하거나 디로드 주차를 넣어 보세요.";
  } else {
    diffJudge.textContent = "감소";
    diffValue.style.color = "var(--bad)";
    diffComment.textContent = "기록이 떨어졌습니다. 피로가 쌓였을 수 있으니 강도를 낮춰 회복하는 편이 좋습니다.";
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

  saveMsg.textContent = `${todayText()} ${events[currentEvent].name} ${currentRM}kg 기록을 저장했습니다.`;

  /* 방금 저장한 기록이 곧 직전 기록이 되므로 비교와 목록을 다시 그린다 */
  compareWithLastRecord();
  drawRecordTable();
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
  saveMsg.textContent = `${events[currentEvent].name} 기록을 모두 삭제했습니다.`;
  compareWithLastRecord();
  drawRecordTable();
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

showEventHint();
calculate();      // 페이지가 열리자마자 기본값으로 한 번 계산해 둔다
