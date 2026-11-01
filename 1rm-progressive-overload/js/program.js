/* =========================================================
   program.js - 주차별 증량 계획(로드맵) 만들기
   담당 기능 : 1RM·훈련 목적·증량률·기간을 받아
               주차별 중량과 세트를 표로 만들어 준다.
   사용 문법 : 객체, 배열, 반복문, 조건문, Math.pow, DOM 생성
   ========================================================= */

/* ---------------------------------------------------------
   1. 훈련 목적별 기준값
   percent : 1RM 대비 훈련 강도
   sets, reps : 세트 수와 반복 수
   --------------------------------------------------------- */
var goals = {
  strength: { label: "근력", percent: 85, sets: 5, reps: 3 },
  hypertrophy: { label: "근비대", percent: 75, sets: 4, reps: 8 },
  endurance: { label: "근지구력", percent: 60, sets: 3, reps: 15 }
};

/* 디로드 주차에 강도를 몇 %p 낮출지 */
var DELOAD_DROP = 15;

/* ---------------------------------------------------------
   2. 화면 요소 찾아 두기
   --------------------------------------------------------- */
var oneRMInput = document.getElementById("oneRM");
var goalSelect = document.getElementById("goal");
var increaseSelect = document.getElementById("increase");
var weeksInput = document.getElementById("weeks");
var useDeloadBox = document.getElementById("useDeload");
var programError = document.getElementById("programError");
var buildBtn = document.getElementById("buildBtn");

var finalRM = document.getElementById("finalRM");
var statGain = document.getElementById("statGain");
var statWeeks = document.getElementById("statWeeks");
var statDeload = document.getElementById("statDeload");

var programBody = document.getElementById("programBody");

/* ---------------------------------------------------------
   3. 입력값 검사
   --------------------------------------------------------- */
function validateProgram(oneRM, weeks) {
  if (isNaN(oneRM) || isNaN(weeks)) {
    programError.textContent = "숫자를 입력해 주세요.";
    return false;
  }
  if (oneRM < 20 || oneRM > 400) {
    programError.textContent = "1RM은 20kg 이상 400kg 이하로 입력해 주세요.";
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
  var oneRM = Number(oneRMInput.value);
  var weeks = Number(weeksInput.value);
  var increase = Number(increaseSelect.value);
  var useDeload = useDeloadBox.checked;
  var goal = goals[goalSelect.value];

  if (validateProgram(oneRM, weeks) === false) {
    return;
  }

  clearTable(programBody);

  var growthCount = 0;    // 실제로 증량한 주차 수
  var deloadCount = 0;    // 디로드 주차 수

  for (var week = 1; week <= weeks; week = week + 1) {

    /* 4주마다 디로드 주차로 삼는다 (설정을 켠 경우에만) */
    var isDeload = false;
    if (useDeload === true && week % 4 === 0) {
      isDeload = true;
    }

    /* 그동안 증량한 횟수만큼 1RM 을 불려 나간다.
       예) 증량률 2.5%, 3번 증량 -> 1RM × 1.025³ */
    var targetRM = oneRM * Math.pow(1 + increase / 100, growthCount);

    /* 디로드 주차에는 강도와 세트를 낮춘다 */
    var percent = goal.percent;
    var sets = goal.sets;
    var note = "증량";

    if (isDeload === true) {
      percent = goal.percent - DELOAD_DROP;
      sets = goal.sets - 1;
      note = "디로드 (회복)";
      deloadCount = deloadCount + 1;
    }

    /* 실제 바벨에 올릴 수 있는 무게로 맞춘다 */
    var load = roundToPlate(targetRM * percent / 100);
    var volume = load * sets * goal.reps;

    /* 표에 한 줄 추가 */
    var row = createRow([
      week + "주차",
      round(targetRM, 1) + "kg",
      percent + "%",
      load + "kg",
      sets + " × " + goal.reps,
      volume + "kg",
      note
    ], false);

    /* 디로드 주차는 색을 다르게 표시한다 */
    if (isDeload === true) {
      row.classList.add("deload");
    }

    programBody.appendChild(row);

    /* 디로드가 아닌 주차만 다음 주 증량에 반영한다 */
    if (isDeload === false) {
      growthCount = growthCount + 1;
    }
  }

  /* --- 요약 정보 채우기 --- */
  var endRM = oneRM * Math.pow(1 + increase / 100, growthCount);

  finalRM.textContent = round(endRM, 1);
  statGain.textContent = "+" + round(endRM - oneRM, 1) + "kg";
  statWeeks.textContent = growthCount + "주";
  statDeload.textContent = deloadCount + "회";
}

/* ---------------------------------------------------------
   5. 이벤트 연결 및 첫 실행
   값을 바꾸면 버튼을 누르지 않아도 표가 다시 그려진다.
   --------------------------------------------------------- */
buildBtn.addEventListener("click", buildProgram);

oneRMInput.addEventListener("input", buildProgram);
weeksInput.addEventListener("input", buildProgram);
goalSelect.addEventListener("change", buildProgram);
increaseSelect.addEventListener("change", buildProgram);
useDeloadBox.addEventListener("change", buildProgram);

buildProgram();   // 페이지가 열리면 기본값으로 한 번 만들어 둔다
