/* =========================================================
   plate.js - 바벨 원판 조합 계산
   담당 기능 : 목표 무게와 바 무게를 받아 한쪽에 끼울 원판을
               큰 것부터 차례로 골라 그림으로 그려 준다.
   사용 강의 : 03 제어문 / 05 DOM / 06 이벤트 / 07 DOM 활용
               09 객체 / 10 문자열과 배열 / 11 배열과 객체
   ========================================================= */

/* ---------------------------------------------------------
   1. 사용할 원판 목록 (무거운 것부터 정렬해 둔다)
   cls 는 CSS 에서 색과 크기를 정해 둔 클래스 이름이다.
   --------------------------------------------------------- */
const plates = [
  { weight: 25, cls: "p25" },
  { weight: 20, cls: "p20" },
  { weight: 15, cls: "p15" },
  { weight: 10, cls: "p10" },
  { weight: 5, cls: "p5" },
  { weight: 2.5, cls: "p25s" },
  { weight: 1.25, cls: "p125" }
];

/* ---------------------------------------------------------
   2. 화면 요소 찾아 두기
   --------------------------------------------------------- */
const targetInput = document.querySelector("#target");
const barSelect = document.querySelector("#barWeight");
const plateError = document.querySelector("#plateError");
const plateBtn = document.querySelector("#plateBtn");

const sideWeight = document.querySelector("#sideWeight");
const actualTotal = document.querySelector("#actualTotal");
const diffWeight = document.querySelector("#diffWeight");
const plateCount = document.querySelector("#plateCount");

const barbell = document.querySelector("#barbell");
const plateText = document.querySelector("#plateText");

/* ---------------------------------------------------------
   3. 입력값 검사 (10 정규표현식)
   --------------------------------------------------------- */
function validatePlate(targetText, bar) {
  if (targetText === "") {
    plateError.textContent = "목표 무게를 입력해 주세요.";
    return false;
  }
  if (isNumberText(targetText) === false) {
    plateError.textContent = "숫자만 입력해 주세요.";
    return false;
  }

  const target = Number(targetText);

  if (target <= 0) {
    plateError.textContent = "무게는 0보다 커야 합니다.";
    return false;
  }
  if (target < bar) {
    plateError.textContent = `목표 무게가 바 무게(${bar}kg)보다 가볍습니다.`;
    return false;
  }
  if (target > 400) {
    plateError.textContent = "400kg 이하로 입력해 주세요.";
    return false;
  }

  plateError.textContent = "";
  return true;
}

/* ---------------------------------------------------------
   4. 한쪽에 끼울 원판 고르기
   큰 원판부터 넣을 수 있는 만큼 넣는 방식이다. (03 제어문)
   --------------------------------------------------------- */
function pickPlates(sideKg) {
  const picked = [];
  let remain = sideKg;

  plates.forEach((plate) => {
    /* 남은 무게가 이 원판보다 크거나 같으면 계속 끼운다 */
    while (remain >= plate.weight) {
      picked.push(plate);
      remain = remain - plate.weight;

      /* 소수점 오차가 쌓이는 것을 막는다 (08 toFixed) */
      remain = round2(remain);
    }
  });

  return picked;
}

/* ---------------------------------------------------------
   5. 바벨 그림 그리기 (07 DOM 활용하기)
   [원판들] [바] [원판들] 순서로 요소를 만들어 붙인다.
   --------------------------------------------------------- */
function drawBarbell(picked) {
  barbell.innerHTML = "";

  if (picked.length === 0) {
    const hint = document.createElement("span");
    hint.className = "hint";
    hint.textContent = "끼울 원판이 없습니다. 바만 사용하세요.";
    barbell.appendChild(hint);
    return;
  }

  /* 왼쪽 원판 : 바깥쪽이 가벼우므로 작은 것부터 그린다 */
  for (let i = picked.length - 1; i >= 0; i = i - 1) {
    barbell.appendChild(makePlateBox(picked[i]));
  }

  /* 가운데 바 */
  const bar = document.createElement("div");
  bar.className = "bar-line";
  barbell.appendChild(bar);

  /* 오른쪽 원판 : 안쪽이 무거우므로 큰 것부터 그린다 */
  picked.forEach((plate) => {
    barbell.appendChild(makePlateBox(plate));
  });
}

/* 원판 하나를 나타내는 요소를 만든다 */
function makePlateBox(plate) {
  const box = document.createElement("div");
  box.className = `plate ${plate.cls}`;
  box.textContent = plate.weight;
  return box;
}

/* ---------------------------------------------------------
   6. 고른 원판을 글로도 적어 준다 (10 배열의 join)
   예) "20kg 2장, 10kg 1장, 2.5kg 1장"
   --------------------------------------------------------- */
function describePlates(picked) {
  if (picked.length === 0) {
    return "";
  }

  /* 무게별로 몇 장인지 세어 둔다 (11 객체를 표처럼 쓰기) */
  const countMap = {};

  picked.forEach((plate) => {
    if (countMap[plate.weight] === undefined) {
      countMap[plate.weight] = 1;
    } else {
      countMap[plate.weight] = countMap[plate.weight] + 1;
    }
  });

  /* 무거운 순서대로 문장을 만든다 */
  const parts = [];

  plates.forEach((plate) => {
    if (countMap[plate.weight] !== undefined) {
      parts.push(`${plate.weight}kg ${countMap[plate.weight]}장`);
    }
  });

  return `한쪽에 끼울 원판 : ${parts.join(", ")}`;
}

/* ---------------------------------------------------------
   7. 전체 계산
   --------------------------------------------------------- */
function calculatePlates() {
  const targetText = targetInput.value.trim();
  const bar = Number(barSelect.value);

  if (validatePlate(targetText, bar) === false) {
    return;
  }

  const target = Number(targetText);

  /* 바를 뺀 나머지를 양쪽으로 나눈다 */
  const sideKg = (target - bar) / 2;
  const picked = pickPlates(sideKg);

  /* 실제로 끼운 무게를 다시 더해 본다 */
  let pickedSum = 0;

  picked.forEach((plate) => {
    pickedSum = pickedSum + plate.weight;
  });

  const actual = bar + pickedSum * 2;
  const diff = actual - target;
  const sign = diff >= 0 ? "+" : "";

  /* --- 결과 표시 --- */
  sideWeight.textContent = round2(pickedSum);
  actualTotal.textContent = `${round2(actual)}kg`;
  diffWeight.textContent = `${sign}${round2(diff)}kg`;
  plateCount.textContent = `${picked.length}장`;

  drawBarbell(picked);
  plateText.textContent = describePlates(picked);
}

/* ---------------------------------------------------------
   8. 이벤트 연결 및 첫 실행
   --------------------------------------------------------- */
plateBtn.addEventListener("click", calculatePlates);
targetInput.addEventListener("input", calculatePlates);
barSelect.addEventListener("change", calculatePlates);

calculatePlates();
