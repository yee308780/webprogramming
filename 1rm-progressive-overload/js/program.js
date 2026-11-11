/* =========================================================
   program.js - 주차별 증량 계획(로드맵) 만들기
   담당 기능 : 1RM·훈련 목적·증량률·기간을 받아
               주차별 중량과 세트를 표로 만들어 준다.
   사용 강의 : 03 제어문 / 05 DOM / 06 이벤트 / 07 DOM 활용
               09 객체 / 10 문자열과 배열 / 11 배열과 객체
               17 웹 API
   ========================================================= */

/* ---------------------------------------------------------
   1. 훈련 목적별 기준값 (09 객체 만들기)
   --------------------------------------------------------- */
const goals = {
  strength: { label: "근력", percent: 85, sets: 5, reps: 3 },
  hypertrophy: { label: "근비대", percent: 75, sets: 4, reps: 8 },
  endurance: { label: "근지구력", percent: 60, sets: 3, reps: 15 }
};

/* 디로드 주차에 강도를 몇 %p 낮출지 */
const DELOAD_DROP = 15;

/* ---------------------------------------------------------
   2. 화면 요소 찾아 두기
   --------------------------------------------------------- */
const oneRMInput = document.querySelector("#oneRM");
const goalSelect = document.querySelector("#goal");
const increaseSelect = document.querySelector("#increase");
const weeksInput = document.querySelector("#weeks");
const useDeloadBox = document.querySelector("#useDeload");
const programError = document.querySelector("#programError");
const buildBtn = document.querySelector("#buildBtn");
const loadRMBtn = document.querySelector("#loadRMBtn");
const loadRMMsg = document.querySelector("#loadRMMsg");

const finalRM = document.querySelector("#finalRM");
const statGain = document.querySelector("#statGain");
const statWeeks = document.querySelector("#statWeeks");
const statDeload = document.querySelector("#statDeload");

const programBody = document.querySelector("#programBody");

/* ---------------------------------------------------------
   3. 입력값 검사 (10 정규표현식)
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
  if (weeks < 4 || weeks > 16) {
    programError.textContent = "계획 기간은 4주 이상 16주 이하로 정해 주세요.";
    return false;
  }

  programError.textContent = "";
  return true;
}

/* ---------------------------------------------------------
   4. 계획 만들기 (핵심)
   --------------------------------------------------------- */
function buildProgram() {
  const rmText = oneRMInput.value.trim();
  const weeksText = weeksInput.value.trim();

  if (validateProgram(rmText, weeksText) === false) {
    return;
  }

  const startRM = Number(rmText);
  const weeks = Number(weeksText);
  const increase = Number(increaseSelect.value);
  const useDeload = useDeloadBox.checked;
  const goal = goals[goalSelect.value];

  clearTable(programBody);

  /* 증량할 때마다 곱해 나가는 값.
     거듭제곱 함수를 쓰지 않고, 주차를 돌면서 직접 곱한다. (03 제어문) */
  let targetRM = startRM;
  let growthCount = 0;    // 실제로 증량한 주차 수
  let deloadCount = 0;    // 디로드 주차 수

  for (let week = 1; week <= weeks; week = week + 1) {
    /* 4주마다 디로드 주차로 삼는다 (설정을 켠 경우에만) */
    const isDeload = useDeload === true && week % 4 === 0;

    /* 디로드 주차에는 강도와 세트를 낮춘다 */
    let percent = goal.percent;
    let sets = goal.sets;
    let note = "증량";

    if (isDeload === true) {
      percent = goal.percent - DELOAD_DROP;
      sets = goal.sets - 1;
      note = "디로드 (회복)";
      deloadCount = deloadCount + 1;
    }

    /* 실제 바벨에 올릴 수 있는 무게로 맞춘다 */
    const load = roundToPlate((targetRM * percent) / 100);
    const volume = load * sets * goal.reps;

    const tr = createRow([
      `${week}주차`,
      `${round1(targetRM)}kg`,
      `${percent}%`,
      `${load}kg`,
      `${sets} × ${goal.reps}`,
      `${volume}kg`,
      note
    ]);

    /* 디로드 주차는 색을 다르게 표시한다 (05 classList) */
    if (isDeload === true) {
      tr.classList.add("deload");
    }

    programBody.appendChild(tr);

    /* 디로드가 아닌 주차만 다음 주 증량에 반영한다 */
    if (isDeload === false) {
      targetRM = targetRM * (1 + increase / 100);
      growthCount = growthCount + 1;
    }
  }

  /* --- 요약 정보 채우기 --- */
  const sign = targetRM - startRM >= 0 ? "+" : "";

  finalRM.textContent = round1(targetRM);
  statGain.textContent = `${sign}${round1(targetRM - startRM)}kg`;
  statWeeks.textContent = `${growthCount}주`;
  statDeload.textContent = `${deloadCount}회`;
}

/* ---------------------------------------------------------
   5. 저장된 기록에서 1RM 불러오기 (17 웹 API)
   측정 화면에서 저장해 둔 기록 중 가장 최근 값을 가져온다.
   --------------------------------------------------------- */
loadRMBtn.addEventListener("click", () => {
  const records = loadRecords();

  if (records.length === 0) {
    loadRMMsg.textContent = "저장된 기록이 없습니다. [측정] 화면에서 먼저 기록을 저장해 주세요.";
    return;
  }

  const last = records[records.length - 1];

  oneRMInput.value = last.rm;
  loadRMMsg.textContent = `${last.date} 기록(${last.rm}kg)을 불러왔습니다.`;
  buildProgram();
});

/* ---------------------------------------------------------
   6. 이벤트 연결 및 첫 실행
   값을 바꾸면 버튼을 누르지 않아도 표가 다시 그려진다.
   --------------------------------------------------------- */
buildBtn.addEventListener("click", buildProgram);

oneRMInput.addEventListener("input", buildProgram);
weeksInput.addEventListener("input", buildProgram);
goalSelect.addEventListener("change", buildProgram);
increaseSelect.addEventListener("change", buildProgram);
useDeloadBox.addEventListener("change", buildProgram);

buildProgram();   // 페이지가 열리면 기본값으로 한 번 만들어 둔다
