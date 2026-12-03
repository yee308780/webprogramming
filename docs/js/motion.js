/* =========================================================
   motion.js - 숫자와 막대가 움직이는 효과
   담당 기능 : (1) 숫자를 이전 값에서 새 값까지 세어 올리기
               (2) 막대를 0 에서 목표 너비까지 늘리기

   결과가 툭 나타나는 것보다, 올라가는 과정을 보여 주면
   값이 얼마나 달라졌는지 눈으로 알 수 있다.
   ========================================================= */

/* 요소마다 돌고 있는 효과를 기억해 둔다.
   값이 연달아 바뀔 때 앞의 효과를 멈추고 새로 시작하기 위해서다. */
const countingTimers = {};
let countingSeq = 0;

/* 소수점 아래가 0 이면 떼어 낸다.
   116.0kg 보다 116kg 이 읽기 편하기 때문이다. */
function trimZero(value, places) {
  const text = value.toFixed(places);

  if (Number(text) === Math.round(Number(text))) {
    return String(Math.round(Number(text)));
  }
  return text;
}

/* ---------------------------------------------------------
   1. 숫자 세어 올리기
   el     : 숫자를 넣을 요소
   to     : 도착할 값
   digits : 소수 자릿수 (기본 1)
   --------------------------------------------------------- */
function countTo(el, to, digits) {
  if (el === null || el === undefined) {
    return;
  }

  const places = digits === undefined ? 1 : digits;

  /* 이 요소에 번호를 붙여 두고 그 번호로 효과를 관리한다 */
  if (el.dataset.countId === undefined) {
    countingSeq = countingSeq + 1;
    el.dataset.countId = String(countingSeq);
  }
  const key = el.dataset.countId;

  if (countingTimers[key] !== undefined) {
    clearInterval(countingTimers[key]);
  }

  const from = Number(el.textContent.replace(/[^0-9.-]/g, ""));
  const start = Number.isFinite(from) ? from : 0;
  const gap = to - start;

  /* 차이가 거의 없으면 바로 적어 넣는다 */
  if (Math.abs(gap) < 0.05) {
    el.textContent = trimZero(to, places);
    return;
  }

  const steps = 22;              // 몇 번에 나누어 올릴지
  let step = 0;

  countingTimers[key] = setInterval(() => {
    step = step + 1;

    if (step >= steps) {
      clearInterval(countingTimers[key]);
      delete countingTimers[key];
      el.textContent = trimZero(to, places);
      return;
    }

    /* 처음엔 빠르고 끝에서 천천히 멈추도록 한다.
       비율을 세 번 곱해 뒤로 갈수록 변화가 작아지게 만든다. */
    const r = step / steps;
    const left = 1 - r;
    const eased = 1 - left * left * left;

    el.textContent = (start + gap * eased).toFixed(places);
  }, 18);
}

/* ---------------------------------------------------------
   1-1. 세고 있던 것을 멈춘다
   화면을 비우거나 종목을 바꿀 때 부른다. 멈추지 않으면 이미 지운
   자리에 앞 종목의 숫자가 다시 써진다.
   --------------------------------------------------------- */
function stopCount(el) {
  if (el === null || el === undefined) {
    return;
  }

  const key = el.dataset.countId;

  if (key !== undefined && countingTimers[key] !== undefined) {
    clearInterval(countingTimers[key]);
    delete countingTimers[key];
  }
}

/* ---------------------------------------------------------
   2. 막대 늘리기
   CSS 에 transition 이 걸려 있으므로 너비만 바꿔 주면 된다.
   0 에서 시작하도록 한 번 비웠다가 넣는다.
   --------------------------------------------------------- */
function growBar(el, percent) {
  if (el === null || el === undefined) {
    return;
  }

  let width = percent;

  if (width < 0) {
    width = 0;
  }
  if (width > 100) {
    width = 100;
  }

  el.style.width = "0%";

  /* 바로 바꾸면 브라우저가 한 번에 처리해 효과가 보이지 않는다.
     아주 짧게 기다렸다가 너비를 준다. */
  setTimeout(() => {
    el.style.width = `${width}%`;
  }, 30);
}
