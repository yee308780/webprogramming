/* =========================================================
   plate.js - 바벨 원판 조합 계산
   담당 기능 : 목표 무게와 바 무게를 받아 한쪽에 끼울 원판을
               큰 것부터 차례로 골라 그림으로 그려 준다.
   사용 문법 : 배열, 반복문, while 문, DOM 생성, 문자열 다루기
   ========================================================= */

/* ---------------------------------------------------------
   1. 사용할 원판 목록 (무거운 것부터 정렬해 둔다)
   cls 는 CSS 에서 색과 크기를 정해 둔 클래스 이름이다.
   --------------------------------------------------------- */
var plates = [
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
var targetInput = document.getElementById("target");
var barSelect = document.getElementById("barWeight");
var plateError = document.getElementById("plateError");
var plateBtn = document.getElementById("plateBtn");

var sideWeight = document.getElementById("sideWeight");
var actualTotal = document.getElementById("actualTotal");
var diffWeight = document.getElementById("diffWeight");
var plateCount = document.getElementById("plateCount");

var barbell = document.getElementById("barbell");
var plateText = document.getElementById("plateText");

/* ---------------------------------------------------------
   3. 입력값 검사
   --------------------------------------------------------- */
function validatePlate(target, bar) {
  if (isNaN(target)) {
    plateError.textContent = "숫자를 입력해 주세요.";
    return false;
  }
  if (target <= 0) {
    plateError.textContent = "무게는 0보다 커야 합니다.";
    return false;
  }
  if (target < bar) {
    plateError.textContent = "목표 무게가 바 무게(" + bar + "kg)보다 가볍습니다.";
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
   큰 원판부터 넣을 수 있는 만큼 넣는 방식이다.
   돌려주는 값은 고른 원판들의 배열이다.
   --------------------------------------------------------- */
function pickPlates(sideKg) {
  var picked = [];
  var remain = sideKg;

  for (var i = 0; i < plates.length; i = i + 1) {
    var w = plates[i].weight;

    /* 남은 무게가 이 원판보다 크거나 같으면 계속 끼운다 */
    while (remain >= w) {
      picked.push(plates[i]);
      remain = remain - w;

      /* 소수점 오차가 쌓이는 것을 막는다 (예: 2.4999999) */
      remain = round(remain, 2);
    }
  }

  return picked;
}

/* ---------------------------------------------------------
   5. 바벨 그림 그리기
   [원판들] [바] [원판들] 순서로 요소를 만들어 붙인다.
   --------------------------------------------------------- */
function drawBarbell(picked) {
  barbell.innerHTML = "";

  if (picked.length === 0) {
    barbell.innerHTML = "<span class='hint'>끼울 원판이 없습니다. 바만 사용하세요.</span>";
    return;
  }

  /* 왼쪽 원판 : 바깥쪽이 가벼우므로 작은 것부터 그린다 */
  for (var i = picked.length - 1; i >= 0; i = i - 1) {
    barbell.appendChild(makePlateBox(picked[i]));
  }

  /* 가운데 바 */
  var bar = document.createElement("div");
  bar.className = "bar-line";
  barbell.appendChild(bar);

  /* 오른쪽 원판 : 안쪽이 무거우므로 큰 것부터 그린다 */
  for (var j = 0; j < picked.length; j = j + 1) {
    barbell.appendChild(makePlateBox(picked[j]));
  }
}

/* 원판 하나를 나타내는 요소를 만든다 */
function makePlateBox(plate) {
  var box = document.createElement("div");
  box.className = "plate " + plate.cls;
  box.textContent = plate.weight;
  return box;
}

/* ---------------------------------------------------------
   6. 고른 원판을 글로도 적어 준다
   예) "20kg 2장, 10kg 1장, 2.5kg 1장"
   --------------------------------------------------------- */
function describePlates(picked) {
  if (picked.length === 0) {
    return "";
  }

  var text = "한쪽에 끼울 원판 : ";
  var countMap = {};          // 무게별로 몇 장인지 세어 둔다

  for (var i = 0; i < picked.length; i = i + 1) {
    var w = picked[i].weight;

    if (countMap[w] === undefined) {
      countMap[w] = 1;
    } else {
      countMap[w] = countMap[w] + 1;
    }
  }

  /* 무거운 순서대로 문장을 만든다 */
  var parts = [];
  for (var j = 0; j < plates.length; j = j + 1) {
    var weight = plates[j].weight;
    if (countMap[weight] !== undefined) {
      parts.push(weight + "kg " + countMap[weight] + "장");
    }
  }

  return text + parts.join(", ");
}

/* ---------------------------------------------------------
   7. 전체 계산
   --------------------------------------------------------- */
function calculatePlates() {
  var target = Number(targetInput.value);
  var bar = Number(barSelect.value);

  if (validatePlate(target, bar) === false) {
    return;
  }

  /* 바를 뺀 나머지를 양쪽으로 나눈다 */
  var sideKg = (target - bar) / 2;
  var picked = pickPlates(sideKg);

  /* 실제로 끼운 무게를 다시 더해 본다 */
  var pickedSum = 0;
  for (var i = 0; i < picked.length; i = i + 1) {
    pickedSum = pickedSum + picked[i].weight;
  }

  var actual = bar + pickedSum * 2;
  var diff = actual - target;

  /* --- 결과 표시 --- */
  sideWeight.textContent = round(pickedSum, 2);
  actualTotal.textContent = round(actual, 2) + "kg";
  diffWeight.textContent = (diff >= 0 ? "+" : "") + round(diff, 2) + "kg";
  plateCount.textContent = picked.length + "장";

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
