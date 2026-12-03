/* =========================================================
   admin.js - 관리자 화면
   담당 기능 : (1) 전체 사용자와 기록 수 요약
               (2) 사용자별 기록 현황 표
               (3) 종목 탭으로 전체 기록 걸러 보기

   서버가 역할을 한 번 더 확인하므로, 주소를 직접 쳐서 들어와도
   관리자가 아니면 기록을 받지 못한다.
   ========================================================= */

requireLogin();

const liftNames = {
  squat: "스쿼트",
  bench: "벤치프레스",
  deadlift: "데드리프트",
  ohp: "오버헤드프레스"
};

const userCount = document.querySelector("#userCount");
const recordCount = document.querySelector("#recordCount");
const userBody = document.querySelector("#userBody");
const allBody = document.querySelector("#allBody");
const allEmpty = document.querySelector("#allEmpty");
const tabs = document.querySelectorAll(".tab");

/* 서버에서 받아 둔 전체 기록 */
let allRecords = [];
let currentLift = "all";

/* ---------------------------------------------------------
   1. 사용자별 현황 표 그리기
   --------------------------------------------------------- */
function drawUserTable(users) {
  clearTable(userBody);

  users.forEach((user) => {
    const roleText = user.role === "admin" ? "관리자" : "사용자";

    const tr = createRow([
      user.id,
      user.name,
      roleText,
      `${user.count}건`,
      user.latest
    ]);

    userBody.appendChild(tr);
  });
}

/* ---------------------------------------------------------
   2. 전체 기록 표 그리기
   종목 탭에서 고른 것만 보여 준다.
   --------------------------------------------------------- */
function drawAllTable() {
  clearTable(allBody);

  const picked = [];

  allRecords.forEach((record) => {
    if (currentLift === "all" || record.lift === currentLift) {
      picked.push(record);
    }
  });

  /* 서버는 저장한 순서대로 주므로 날짜순이 아니다.
     최근 기록이 위로 오도록 날짜 기준으로 정렬한다. */
  picked.sort((a, b) => {
    if (a.date === b.date) {
      return b.id - a.id;
    }
    return a.date < b.date ? 1 : -1;
  });

  if (picked.length === 0) {
    allEmpty.innerHTML =
      `<div class="empty">` +
      `<span class="mark">📭</span>` +
      `<p>이 종목으로 저장된 기록이 아직 없어요.</p>` +
      `</div>`;
    return;
  }

  allEmpty.innerHTML = "";

  /* 위에서 최근 순으로 정렬해 두었으므로 앞에서부터 그린다 */
  for (let i = 0; i < picked.length; i = i + 1) {
    const record = picked[i];

    const tr = createRow([
      record.date,
      record.userId,
      liftNames[record.lift],
      `${record.weight}kg`,
      `${record.reps}회`,
      `${record.rm}kg`
    ]);

    allBody.appendChild(tr);
  }
}

/* ---------------------------------------------------------
   3. 종목 탭 (버튼 id 가 "tab-squat" 모양이다)
   --------------------------------------------------------- */
tabs.forEach((tab) => {
  tab.addEventListener("click", (e) => {
    tabs.forEach((other) => other.classList.remove("active"));
    e.target.classList.add("active");

    currentLift = e.target.id.split("-")[1];
    drawAllTable();
  });
});

/* ---------------------------------------------------------
   4. 첫 실행 — 서버에서 받아 와 화면을 채운다
   --------------------------------------------------------- */
async function loadAdmin() {
  const result = await fetchAdminRecords();

  if (result.ok !== true) {
    showToast(result.message, "bad");

    /* 관리자가 아니면 측정 화면으로 돌려보낸다 */
    setTimeout(() => {
      window.location.href = "main.html";
    }, 1500);
    return;
  }

  allRecords = result.records;

  userCount.textContent = result.users.length;
  recordCount.textContent = allRecords.length;

  drawUserTable(result.users);
  drawAllTable();
}

loadAdmin();
