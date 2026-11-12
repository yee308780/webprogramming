/* =========================================================
   total.js - 3대 합계와 목표 도달 시점 계산
   담당 기능 : (1) 저장된 기록에서 종목별 최고 1RM 을 찾아 합계 계산
               (2) 종목별 기록과 비중 막대 표시
               (3) 목표 합계까지 몇 주 걸릴지, 그때가 언제인지 계산
   사용 강의 : 03 제어문(while) / 05 DOM / 06 이벤트 / 07 DOM 활용
               08 내장 객체(Date) / 09 객체 / 10 문자열과 배열
               11 배열과 객체 / 17 웹 API
   ========================================================= */

/* ---------------------------------------------------------
   1. 데이터 정의 (09 객체 만들기)
   big 이 true 인 세 종목을 더한 것이 흔히 말하는 "3대" 이다.
   오버헤드프레스는 3대에 넣지 않지만 기록은 함께 보여 준다.
   --------------------------------------------------------- */
const liftList3 = [
  { key: "squat", name: "스쿼트", big: true },
  { key: "bench", name: "벤치프레스", big: true },
  { key: "deadlift", name: "데드리프트", big: true },
  { key: "ohp", name: "오버헤드프레스", big: false }
];

/* ---------------------------------------------------------
   2. 화면 요소 찾아 두기 (05)
   --------------------------------------------------------- */
const totalValue = document.querySelector("#totalValue");
const totalMsg = document.querySelector("#totalMsg");
const liftListBox = document.querySelector("#liftList");

const targetInput = document.querySelector("#targetTotal");
const goalIncrease = document.querySelector("#goalIncrease");
const targetError = document.querySelector("#targetError");
const predictBtn = document.querySelector("#predictBtn");
const weeksNeeded = document.querySelector("#weeksNeeded");
const dateNeeded = document.querySelector("#dateNeeded");
const predictMsg = document.querySelector("#predictMsg");

/* 계산해 둔 지금 3대 합계. 목표 계산에서 다시 쓴다. */
let currentTotal = 0;

/* ---------------------------------------------------------
   3. 한 종목의 최고 기록을 찾는다 (17 웹 API, 03 제어문)
   기록이 없으면 null 을 돌려준다.
   --------------------------------------------------------- */
function findBestRecord(liftKey) {
  const records = getRecordsOf(liftKey);

  if (records.length === 0) {
    return null;
  }

  let best = records[0];

  records.forEach((record) => {
    if (record.rm > best.rm) {
      best = record;
    }
  });

  return best;
}

/* ---------------------------------------------------------
   4. 3대 합계와 종목별 목록 그리기 (07 DOM 활용하기)
   --------------------------------------------------------- */
function drawTotal() {
  liftListBox.innerHTML = "";

  let sum = 0;        // 3대 합계
  let bigCount = 0;   // 3대 중 기록이 있는 종목 수

  /* 먼저 합계를 구한다. 막대 비중을 계산하려면 합계가 먼저 필요하다. */
  liftList3.forEach((lift) => {
    const best = findBestRecord(lift.key);

    if (best !== null && lift.big === true) {
      sum = sum + best.rm;
      bigCount = bigCount + 1;
    }
  });

  currentTotal = round1(sum);

  /* --- 큰 숫자와 안내 문구 --- */
  if (bigCount === 0) {
    totalValue.textContent = "-";
    totalMsg.textContent = "아직 저장한 기록이 없어요. 측정 화면에서 기록을 저장해 보세요.";
  } else {
    totalValue.textContent = currentTotal;

    if (bigCount === 3) {
      totalMsg.textContent = "스쿼트 · 벤치프레스 · 데드리프트 최고 기록을 더한 값이에요.";
    } else {
      totalMsg.textContent = `3대 중 ${bigCount}종목만 기록이 있어요. 나머지도 재 보면 정확해집니다.`;
    }
  }

  /* --- 종목별 줄 만들기 --- */
  liftList3.forEach((lift) => {
    const best = findBestRecord(lift.key);

    const row = document.createElement("div");
    row.className = "lift-row";

    /* 종목 이름 */
    const nameBox = document.createElement("small");
    nameBox.textContent = lift.big === true ? lift.name : `${lift.name} (3대 제외)`;
    row.appendChild(nameBox);

    if (best === null) {
      const none = document.createElement("b");
      none.textContent = "기록 없음";
      none.className = "lift-none";
      row.appendChild(none);
    } else {
      const value = document.createElement("b");
      value.textContent = `${best.rm}kg`;
      row.appendChild(value);

      /* 비중 막대. 3대에 들어가는 종목만 합계 대비 비율을 그린다. (05 style) */
      const barBox = document.createElement("div");
      barBox.className = "lift-bar";

      const bar = document.createElement("div");
      bar.className = "lift-bar-fill";

      if (lift.big === true && sum > 0) {
        bar.style.width = `${Math.round((best.rm / sum) * 100)}%`;
      } else {
        bar.style.width = "0%";
      }

      barBox.appendChild(bar);
      row.appendChild(barBox);

      const date = document.createElement("span");
      date.textContent = `${best.date} 측정`;
      row.appendChild(date);
    }

    liftListBox.appendChild(row);
  });
}

/* ---------------------------------------------------------
   5. 목표까지 몇 주 걸릴지 계산 (03 제어문의 while)
   목표에 닿을 때까지 한 주씩 증량해 보면서 주를 센다.
   영영 닿지 못하는 경우를 대비해 520주(10년)에서 멈춘다.
   --------------------------------------------------------- */
function countWeeksToTarget(start, target, rate) {
  let value = start;
  let weeks = 0;

  while (value < target && weeks < 520) {
    value = value * (1 + rate / 100);
    weeks = weeks + 1;
  }

  return weeks;
}

/* ---------------------------------------------------------
   6. 오늘부터 N주 뒤 날짜를 구한다 (08 Date)
   --------------------------------------------------------- */
function dateAfterWeeks(weeks) {
  const day = new Date();
  day.setDate(day.getDate() + weeks * 7);

  const year = day.getFullYear();
  const month = day.getMonth() + 1;   // getMonth()는 0부터 시작한다

  if (month <= 3) {
    return `${year}년 ${month}월쯤`;
  }
  return `${year}년 ${month}월쯤`;
}

/* ---------------------------------------------------------
   7. 목표 계산 실행
   --------------------------------------------------------- */
function predict() {
  const targetText = targetInput.value.trim();

  if (currentTotal === 0) {
    targetError.textContent = "";
    weeksNeeded.textContent = "-";
    dateNeeded.textContent = "-";
    predictMsg.textContent = "먼저 측정 화면에서 기록을 저장해 주세요.";
    return;
  }

  if (targetText === "") {
    targetError.textContent = "목표 합계를 입력해 주세요.";
    return;
  }
  if (isNumberText(targetText) === false) {
    targetError.textContent = "숫자만 입력해 주세요.";
    return;
  }

  const target = Number(targetText);

  if (target < 30 || target > 1000) {
    targetError.textContent = "목표는 30kg 이상 1000kg 이하로 입력해 주세요.";
    return;
  }

  targetError.textContent = "";

  /* 이미 목표를 넘었다면 계산할 필요가 없다 */
  if (currentTotal >= target) {
    weeksNeeded.textContent = "이미 달성";
    dateNeeded.textContent = `지금 ${currentTotal}kg`;
    predictMsg.textContent = "축하해요. 목표를 이미 넘었어요. 더 높은 목표를 넣어 보세요.";
    return;
  }

  const rate = Number(goalIncrease.value);
  const weeks = countWeeksToTarget(currentTotal, target, rate);

  if (weeks >= 520) {
    weeksNeeded.textContent = "계산 불가";
    dateNeeded.textContent = "-";
    predictMsg.textContent = "증량률을 올리거나 목표를 낮춰 보세요.";
    return;
  }

  weeksNeeded.textContent = `약 ${weeks}주`;
  dateNeeded.textContent = dateAfterWeeks(weeks);
  predictMsg.textContent =
    `지금 ${currentTotal}kg 에서 주당 ${rate}% 씩 올리면 ${target}kg 까지 약 ${weeks}주 걸려요. ` +
    "실제로는 더디게 오를 수 있으니 여유를 두고 보세요.";
}

/* ---------------------------------------------------------
   8. 이벤트 연결 및 첫 실행
   --------------------------------------------------------- */
predictBtn.addEventListener("click", predict);

targetInput.addEventListener("input", () => {
  targetError.textContent = "";
  predictMsg.textContent = "";
});
goalIncrease.addEventListener("change", () => {
  predictMsg.textContent = "";
});

drawTotal();
predict();
