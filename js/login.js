/* =========================================================
   login.js - 로그인 화면
   담당 기능 : (1) 입력값 검사
               (2) 서버에 로그인 요청
               (3) 성공하면 측정 화면으로 이동
   ========================================================= */

const loginId = document.querySelector("#loginId");
const loginPw = document.querySelector("#loginPw");
const loginError = document.querySelector("#loginError");
const loginBtn = document.querySelector("#loginBtn");

/* 이미 로그인한 상태로 들어오면 바로 측정 화면으로 보낸다 */
if (isLoggedIn() === true) {
  window.location.href = "main.html";
}

async function doLogin() {
  const id = loginId.value.trim();
  const pw = loginPw.value;

  if (id === "") {
    loginError.textContent = "아이디를 입력해 주세요.";
    loginId.focus();
    return;
  }
  if (pw === "") {
    loginError.textContent = "비밀번호를 입력해 주세요.";
    loginPw.focus();
    return;
  }

  loginError.textContent = "";
  loginBtn.disabled = true;
  loginBtn.textContent = "확인하는 중...";

  const result = await loginRequest(id, pw);

  loginBtn.disabled = false;
  loginBtn.textContent = "로그인";

  if (result.ok !== true) {
    loginError.textContent = result.message;
    return;
  }

  saveLogin(result.token, result.user);
  showToast(`${result.user.name}님, 반갑습니다.`, "ok");

  /* 알림을 잠깐 보여 준 뒤 이동한다 */
  setTimeout(() => {
    if (result.user.role === "admin") {
      window.location.href = "admin.html";
    } else {
      window.location.href = "main.html";
    }
  }, 700);
}

/* ---------- 이벤트 연결 (06) ---------- */
loginBtn.addEventListener("click", doLogin);

/* 엔터로도 로그인되게 한다 */
loginId.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    doLogin();
  }
});
loginPw.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    doLogin();
  }
});

loginId.addEventListener("input", () => {
  loginError.textContent = "";
});
loginPw.addEventListener("input", () => {
  loginError.textContent = "";
});

/* ---------- 기본 계정 채우기 ---------- */
document.querySelector("#fillTest").addEventListener("click", () => {
  loginId.value = "test";
  loginPw.value = "test1234";
  loginError.textContent = "";
  loginPw.focus();
});

document.querySelector("#fillAdmin").addEventListener("click", () => {
  loginId.value = "admin";
  loginPw.value = "admin1234";
  loginError.textContent = "";
  loginPw.focus();
});
