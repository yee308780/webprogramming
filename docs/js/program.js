/* =========================================================
   program.js - 운동별 주차 증량 계획 만들기
   담당 기능 : (1) 운동 선택 탭 전환
               (2) 선택한 운동의 1RM 과 설정으로 주차별 로드맵 생성
               (3) 서버에 저장해 둔 측정 기록에서 1RM 가져오기
   ========================================================= */

/* 로그인하지 않았으면 이 화면을 쓸 수 없다 */
requireLogin();

/* ---------------------------------------------------------
   1. 데이터 정의
   --------------------------------------------------------- */
const lifts = {
  squat: { name: "스쿼트" },
  bench: { name: "벤치프레스" },
  deadlift: { name: "데드리프트" },
  ohp: { name: "오버헤드프레스" }
};

/* 운동마다 입력한 1RM 을 따로 기억해 둔다.
   탭을 바꿔도 앞서 넣은 값이 사라지지 않도록 하기 위해서다. */
const rmValues = {
  squat: 100,
  bench: 70,
  deadlift: 120,
  ohp: 40
};

let currentLift = "squat";    // 지금 보고 있는 운동

/* 훈련 목적별 기준값 */
const goals = {
  strength: { label: "근력", percent: 85, sets: 5, reps: 3 },
  hypertrophy: { label: "근비대", percent: 75, sets: 4, reps: 8 },
  endurance: { label: "근지구력", percent: 60, sets: 3, reps: 15 }
};

/* 쉬어 가는 주에 강도를 몇 %p 낮출지 */
const DELOAD_DROP = 15;

/* 한 주에 올리는 비율. 일반적으로 권하는 2.5% 로 고정한다. */
const WEEKLY_INCREASE = 2.5;

/* ---------------------------------------------------------
   2. 화면 요소 찾아 두기
   --------------------------------------------------------- */
const oneRMInput = document.querySelector("#oneRM");
const goalSelect = document.querySelector("#goal");
const weeksInput = document.querySelector("#weeks");
const useDeloadBox = document.querySelector("#useDeload");
const programError = document.querySelector("#programError");
const buildBtn = document.querySelector("#buildBtn");
const buildMsg = document.querySelector("#buildMsg");
const loadRMBtn = document.querySelector("#loadRMBtn");
const loadRMMsg = document.querySelector("#loadRMMsg");

const summaryTitle = document.querySelector("#summaryTitle");
const roadmapTitle = document.querySelector("#roadmapTitle");
const finalRM = document.querySelector("#finalRM");
const gainMsg = document.querySelector("#gainMsg");
const statWeeks = document.querySelector("#statWeeks");
const statDeload = document.querySelector("#statDeload");

const programBody = document.querySelector("#programBody");
const tabs = document.querySelectorAll(".tab");

/* ---------------------------------------------------------
   3. 운동 선택 탭
   버튼의 id 가 "tab-squat" 모양이므로 "-" 로 잘라 운동을 얻는다.
   --------------------------------------------------------- */
tabs.forEach((tab) => {
  tab.addEventListener("click", (e) => {
    tabs.forEach((other) => other.classList.remove("active"));
    e.target.classList.add("active");

    currentLift = e.target.id.split("-")[1];

    /* 그 운동에 기억해 둔 1RM 을 입력칸에 다시 넣는다 */
    oneRMInput.value = rmValues[currentLift];
    loadRMMsg.textContent = "";
    buildMsg.textContent = "";

    buildProgram();
  });
});

/* ---------------------------------------------------------
   4. 입력값 검사
   --------------------------------------------------------- */
function validateProgram(rmText, weeksText) {
  if (rmText === "" || weeksText === "") {
    programError.textContent = "1RM 과 계획 기간을 모두 입력해 주세요.";
    return false;
  }
  if (isNumberText(rmText) === false || isNumberText(weeksText) === false) {
    programError.textContent = "숫자만 입력해 주세요.";
    return false;
  }

  const oneRM = Number(rmText);
  const weeks = Number(weeksText);

  if (oneRM < 20 || oneRM > 400) {
    programError.textContent = "1RM 은 20kg 이상 400kg 이하로 입력해 주세요.";
    return false;
  }
  /* 4.5 주처럼 소수를 넣으면 요약에는 4.5주, 표에는 4주까지만 나와 서로 어긋난다 */
  if (Number.isInteger(weeks) === false) {
    programError.textContent = "계획 기간은 정수(주 단위)로 입력해 주세요.";
    return false;
  }
  if (weeks < 4 || weeks > 16) {
    programError.textContent = "계획 기간은 4주 이상 16주 이하로 정해 주세요.";
    return false;
  }

  programError.textContent = "";
  return true;
}

/* ---------------------------------------------------------
   5. 계획 만들기 (핵심)
   --------------------------------------------------------- */
function buildProgram() {
  const rmText = oneRMInput.value.trim();
  const weeksText = weeksInput.value.trim();

  const liftName = lifts[currentLift].name;
  summaryTitle.textContent = `${liftName} 마지막 주 목표`;
  roadmapTitle.textContent = `${liftName} 주차별 로드맵`;

  if (validateProgram(rmText, weeksText) === false) {
    clearTable(programBody);
    finalRM.textContent = "-";
    gainMsg.textContent = "-";
    statWeeks.textContent = "-";
    statDeload.textContent = "-";
    buildMsg.textContent = "";
    return false;      // 계획을 만들지 못했음을 알린다
  }

  const startRM = Number(rmText);
  const weeks = Number(weeksText);
  const useDeload = useDeloadBox.checked;
  const goal = goals[goalSelect.value];

  /* 지금 운동의 1RM 을 기억해 둔다 */
  rmValues[currentLift] = startRM;

  clearTable(programBody);

  /* 증량할 때마다 곱해 나간다.
     거듭제곱 함수를 쓰지 않고 주차를 돌면서 직접 곱한다. */
  let targetRM = startRM;
  let deloadCount = 0;    // 쉬어 가는 주 수

  /* 먼저 주차별 값을 모두 계산해 둔다.
     표 안에 막대를 깔려면 가장 무거운 주가 얼마인지 알아야 하기 때문이다. */
  const rows = [];
  let maxLoad = 0;

  for (let week = 1; week <= weeks; week = week + 1) {
    /* 4주마다 쉬어 가는 주로 삼는다 (설정을 켠 경우에만) */
    const isDeload = useDeload === true && week % 4 === 0;

    let percent = goal.percent;
    let sets = goal.sets;
    let note = "증량";

    if (isDeload === true) {
      percent = goal.percent - DELOAD_DROP;
      sets = goal.sets - 1;
      note = "쉬어 가는 주";
      deloadCount = deloadCount + 1;
    }

    /* 실제 바벨에 올릴 수 있는 무게로 맞춘다 */
    const load = roundToPlate((targetRM * percent) / 100);

    if (load > maxLoad) {
      maxLoad = load;
    }

    rows.push({
      week: week,
      targetRM: round1(targetRM),
      percent: percent,
      load: load,
      sets: sets,
      volume: load * sets * goal.reps,
      note: note,
      isDeload: isDeload
    });

    /* 쉬어 가는 주가 아닐 때만 다음 주 증량에 반영한다 */
    if (isDeload === false) {
      targetRM = targetRM * (1 + WEEKLY_INCREASE / 100);
    }
  }

  /* 계산한 값으로 표를 그린다.
     한 줄씩 차례로 나타나고 막대가 늘어나므로,
     주가 지날수록 중량이 오르는 흐름이 눈에 보인다. */
  rows.forEach((row, index) => {
    const tr = createRow([
      `${row.week}주차`,
      `${row.targetRM}kg`,
      `${row.percent}%`,
      "",                                  // 훈련 중량 칸은 아래에서 막대와 함께 채운다
      `${row.sets} × ${goal.reps}`,
      `${row.volume}kg`,
      row.note
    ]);

    /* 훈련 중량 칸에 막대를 깔아 증량 흐름이 한눈에 보이게 한다 */
    const loadTd = tr.children[3];
    const width = (row.load / maxLoad) * 100;

    loadTd.className = "bar-cell";
    loadTd.innerHTML =
      `<span class="bar"></span>` +
      `<span class="bar-text">${row.load}kg</span>`;

    /* 쉬어 가는 주는 색을 다르게 표시한다 */
    if (row.isDeload === true) {
      tr.classList.add("deload");
    }

    tr.classList.add("row-in");
    programBody.appendChild(tr);

    /* 주차 순서대로 조금씩 늦게 나타나게 한다 */
    setTimeout(() => {
      tr.classList.add("show");
      tr.querySelector(".bar").style.width = `${round1(width)}%`;
    }, 40 + index * 55);
  });

  /* --- 요약 정보 채우기 ---
     targetRM 은 마지막 주를 그린 뒤 한 번 더 증량한 값이라,
     표에 없는 "그다음 주" 수치가 된다. 표의 마지막 줄을 그대로 쓴다. */
  const lastWeek = rows[rows.length - 1].targetRM;
  const gain = lastWeek - startRM;
  const sign = gain >= 0 ? "+" : "";

  countTo(finalRM, round1(lastWeek), 1);
  gainMsg.textContent = `지금보다 ${sign}${round1(gain)}kg 늘어나요.`;
  statWeeks.textContent = `${weeks}주`;
  statDeload.textContent = `${deloadCount}회`;

  return true;       // 계획을 정상적으로 만들었다
}

/* ---------------------------------------------------------
   6. 측정 기록에서 1RM 가져오기
   지금 고른 운동의 가장 최근 기록을 찾아 입력칸에 넣는다.
   --------------------------------------------------------- */
loadRMBtn.addEventListener("click", async () => {
  /* 누른 시점의 운동을 붙잡아 둔다. 응답을 기다리는 사이 탭을 바꾸면
     스쿼트 기록이 벤치프레스 칸에 들어가기 때문이다. */
  const asked = currentLift;
  const liftName = lifts[asked].name;

  loadRMBtn.disabled = true;
  const result = await fetchRecords(asked);
  loadRMBtn.disabled = false;

  if (result.ok !== true) {
    loadRMMsg.textContent = result.message;
    return;
  }

  const records = result.records;

  /* 가져온 값은 그 운동의 기억 칸에 넣어 둔다 */
  if (records.length === 0) {
    if (asked === currentLift) {
      loadRMMsg.textContent = `저장된 ${liftName} 기록이 없어요. 측정 화면에서 먼저 저장해 주세요.`;
    }
    return;
  }

  const last = records[records.length - 1];
  rmValues[asked] = last.rm;

  /* 그 사이 다른 탭으로 옮겼으면 입력칸은 건드리지 않는다 */
  if (asked !== currentLift) {
    return;
  }

  oneRMInput.value = last.rm;
  loadRMMsg.textContent = `${last.date} 기록 ${last.rm}kg 을 가져왔어요.`;
  showToast(`${liftName} 최신 기록 ${last.rm}kg 을 가져왔어요.`, "ok");

  buildProgram();
});

/* ---------------------------------------------------------
   7. 이벤트 연결 및 첫 실행
   값을 바꾸면 버튼을 누르지 않아도 표가 다시 그려진다.
   --------------------------------------------------------- */
/* 설정을 바꾸면 표가 바로 다시 그려지므로, [계획 만들기] 버튼을 눌렀을 때는
   표가 아니라 "만들었다"는 응답을 보여 준다.
   그렇지 않으면 눌러도 화면이 그대로여서 동작하지 않는 것처럼 보인다. */
buildBtn.addEventListener("click", () => {
  if (buildProgram() === true) {
    const liftName = lifts[currentLift].name;
    buildMsg.textContent = `${liftName} ${weeksInput.value.trim()}주 계획을 만들었어요. 아래 로드맵을 확인해 보세요.`;
  }
});

/* 설정이 바뀌면 안내 문구를 지우고 표만 다시 그린다 */
function rebuild() {
  buildMsg.textContent = "";
  buildProgram();
}

oneRMInput.addEventListener("input", () => {
  loadRMMsg.textContent = "";
  rebuild();
});
weeksInput.addEventListener("input", rebuild);
goalSelect.addEventListener("change", rebuild);
useDeloadBox.addEventListener("change", rebuild);

buildProgram();   // 페이지가 열리면 기본값으로 한 번 만들어 둔다
