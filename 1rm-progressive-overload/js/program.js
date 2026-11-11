/* 네 가지 운동의 1RM을 각각 사용해 주차별 증량 계획을 만든다. */
const lifts = [
  { key: "squat", name: "스쿼트" },
  { key: "bench", name: "벤치프레스" },
  { key: "ohp", name: "오버헤드프레스" },
  { key: "deadlift", name: "데드리프트" }
];

const goals = {
  strength: { percent: 85, sets: 5, reps: 3 },
  hypertrophy: { percent: 75, sets: 4, reps: 8 },
  endurance: { percent: 60, sets: 3, reps: 15 }
};
const DELOAD_DROP = 15;

const goalSelect = document.querySelector("#goal");
const increaseSelect = document.querySelector("#increase");
const weeksInput = document.querySelector("#weeks");
const useDeloadBox = document.querySelector("#useDeload");
const programError = document.querySelector("#programError");
const loadRMMsg = document.querySelector("#loadRMMsg");
const liftSummary = document.querySelector("#liftSummary");
const programBody = document.querySelector("#programBody");
const programStatus = document.querySelector("#programStatus");
const statWeeks = document.querySelector("#statWeeks");
const statDeload = document.querySelector("#statDeload");

function clearProgram() {
  clearTable(programBody);
  liftSummary.replaceChildren();
  statWeeks.textContent = "-";
  statDeload.textContent = "-";
}

function readProgramInputs() {
  const startRMs = {};
  for (const lift of lifts) {
    const text = document.querySelector(`#rm-${lift.key}`).value.trim();
    if (!isNumberText(text) || Number(text) < 20 || Number(text) > 400) {
      programError.textContent = `${lift.name} 1RM을 20~400kg 사이의 숫자로 입력해 주세요.`;
      return null;
    }
    startRMs[lift.key] = Number(text);
  }

  const weeksText = weeksInput.value.trim();
  const weeks = Number(weeksText);
  if (!isNumberText(weeksText) || !Number.isInteger(weeks) || weeks < 4 || weeks > 16) {
    programError.textContent = "계획 기간은 4~16주 사이의 정수로 입력해 주세요.";
    return null;
  }
  programError.textContent = "";
  return { startRMs, weeks };
}

function buildProgram() {
  const inputs = readProgramInputs();
  clearProgram();
  programStatus.textContent = "";
  if (inputs === null) return false;

  const { startRMs, weeks } = inputs;
  const targetRMs = { ...startRMs };
  const increase = Number(increaseSelect.value);
  const goal = goals[goalSelect.value];
  const useDeload = useDeloadBox.checked;
  let trainingWeeks = 0;
  let deloadWeeks = 0;

  for (let week = 1; week <= weeks; week += 1) {
    // 이전 주가 훈련 주차였을 때만 이번 주 목표를 올린다.
    if (week > 1 && !(useDeload && (week - 1) % 4 === 0)) {
      for (const lift of lifts) {
        targetRMs[lift.key] *= 1 + increase / 100;
      }
    }

    const isDeload = useDeload && week % 4 === 0;
    const percent = goal.percent - (isDeload ? DELOAD_DROP : 0);
    const sets = goal.sets - (isDeload ? 1 : 0);
    if (isDeload) deloadWeeks += 1;
    else trainingWeeks += 1;

    for (const lift of lifts) {
      const target = targetRMs[lift.key];
      const load = roundToPlate(target * percent / 100);
      const row = createRow([
        `${week}주차`, lift.name, `${round1(target)}kg`, `${percent}%`,
        `${load}kg`, `${sets} × ${goal.reps}`, `${load * sets * goal.reps}kg`,
        isDeload ? "디로드 (회복)" : "증량"
      ]);
      if (isDeload) row.classList.add("deload");
      programBody.appendChild(row);
    }
  }

  for (const lift of lifts) {
    const item = document.createElement("div");
    item.className = "lift-result";
    const name = document.createElement("small");
    name.textContent = lift.name;
    const value = document.createElement("b");
    value.textContent = `${round1(targetRMs[lift.key])}kg`;
    const gain = document.createElement("span");
    gain.textContent = `+${round1(targetRMs[lift.key] - startRMs[lift.key])}kg`;
    item.append(name, value, gain);
    liftSummary.appendChild(item);
  }
  statWeeks.textContent = `${trainingWeeks}주`;
  statDeload.textContent = `${deloadWeeks}회`;
  return true;
}

document.querySelector("#loadRMBtn").addEventListener("click", () => {
  const records = loadRecords();
  const found = [];

  for (const lift of lifts) {
    for (let i = records.length - 1; i >= 0; i -= 1) {
      const record = records[i];
      if (record.event === lift.key && Number(record.rm) >= 20 && Number(record.rm) <= 400) {
        document.querySelector(`#rm-${lift.key}`).value = record.rm;
        found.push(lift.name);
        break;
      }
    }
  }

  loadRMMsg.textContent = found.length === 0
    ? "저장된 운동 기록이 없습니다. 측정 화면에서 기록을 저장해 주세요."
    : `${found.join(", ")}의 최신 기록을 불러왔습니다. 기록이 없는 운동은 입력값을 유지했습니다.`;
  buildProgram();
});

document.querySelector("#buildBtn").addEventListener("click", () => {
  if (buildProgram()) {
    programStatus.textContent = `${weeksInput.value.trim()}주 계획이 만들어졌습니다. 운동별 중량을 아래에서 확인하세요.`;
    programStatus.scrollIntoView({ behavior: "smooth", block: "start" });
  }
});
for (const lift of lifts) {
  document.querySelector(`#rm-${lift.key}`).addEventListener("input", buildProgram);
}
weeksInput.addEventListener("input", buildProgram);
goalSelect.addEventListener("change", buildProgram);
increaseSelect.addEventListener("change", buildProgram);
useDeloadBox.addEventListener("change", buildProgram);
buildProgram();
