/* =========================================================
   api.js - 서버와 주고받는 부분을 한곳에 모은다
   담당 기능 : (1) 서버 주소 정하기
               (2) 로그인 상태(토큰·사용자) 보관
               (3) fetch 로 서버 부르기
   ========================================================= */

/* ---------------------------------------------------------
   1. 서버 주소
   같은 서버에서 화면을 받았으면 주소를 비워 두고(상대 경로),
   GitHub Pages 처럼 서버가 없는 곳에서 열었으면 배포한 서버를 부른다.
   --------------------------------------------------------- */
const RENDER_URL = "https://progressive-overload-10f5.onrender.com";

function apiBase() {
  if (window.location.hostname.indexOf("github.io") !== -1) {
    return RENDER_URL;
  }
  return "";
}

/* ---------------------------------------------------------
   2. 로그인 상태 보관
   --------------------------------------------------------- */
const TOKEN_KEY = "overload-token";
const USER_KEY = "overload-user";

function saveLogin(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

function clearLogin() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function getUser() {
  const text = localStorage.getItem(USER_KEY);

  if (text === null) {
    return null;
  }

  /* 저장된 값이 깨졌을 때 화면 전체가 멈추지 않도록 감싼다 */
  try {
    return JSON.parse(text);
  } catch (error) {
    clearLogin();
    return null;
  }
}

function isLoggedIn() {
  return getToken() !== null;
}

/* ---------------------------------------------------------
   3. 서버 부르기
   성공하면 서버가 보낸 객체를, 실패하면 ok:false 를 돌려준다.
   --------------------------------------------------------- */
async function callApi(method, path, body) {
  const options = {
    method: method,
    headers: { "Content-Type": "application/json" }
  };

  const token = getToken();
  if (token !== null) {
    options.headers.Authorization = `Bearer ${token}`;
  }

  if (body !== undefined) {
    options.body = JSON.stringify(body);
  }

  let response;

  /* 무료 서버는 한동안 요청이 없으면 잠들고, 깨어나는 데 30초~1분이 걸린다.
     3초가 지나도 답이 없으면 안내를 띄워 화면이 멈춘 것으로 오해하지 않게 한다. */
  let waking = false;
  const wakeTimer = setTimeout(() => {
    waking = true;
    showToast("서버를 깨우는 중이에요. 처음 접속은 1분 가까이 걸릴 수 있어요.", undefined, true);
  }, 3000);

  try {
    response = await fetch(apiBase() + path, options);
  } catch (error) {
    clearTimeout(wakeTimer);
    if (waking === true) {
      hideToast();
    }
    return { ok: false, message: "서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요." };
  }

  clearTimeout(wakeTimer);
  if (waking === true) {
    hideToast();
  }

  /* 토큰이 더 이상 통하지 않으면 로그인 화면으로 보낸다.
     다만 로그인 요청 자체의 401 은 "비밀번호가 틀렸다" 는 뜻이므로
     여기서 가로채면 안 된다. 가로채면 화면이 새로 열리면서
     서버가 보낸 안내 문구가 보이지 않는다. */
  if (response.status === 401 && path !== "/api/login") {
    clearLogin();
    goLogin();
    return { ok: false, message: "다시 로그인해 주세요." };
  }

  /* 서버가 JSON 이 아닌 것을 돌려줄 수 있다. 그때 무슨 일이 있었는지
     "연결 실패" 로 덮지 않고 상태 코드를 그대로 알려 준다. */
  try {
    return await response.json();
  } catch (error) {
    return { ok: false, message: `서버가 응답했지만 내용을 읽지 못했어요. (상태 ${response.status})` };
  }
}

/* ---------------------------------------------------------
   4. 화면에서 쓰는 함수들
   --------------------------------------------------------- */
function loginRequest(id, pw) {
  return callApi("POST", "/api/login", { id: id, pw: pw });
}

function fetchRecords(lift) {
  if (lift === undefined) {
    return callApi("GET", "/api/records");
  }
  return callApi("GET", `/api/records?lift=${lift}`);
}

function createRecord(record) {
  return callApi("POST", "/api/records", record);
}

function deleteRecord(id) {
  return callApi("DELETE", `/api/records/${id}`);
}

function deleteRecordsOf(lift) {
  return callApi("DELETE", `/api/records?lift=${lift}`);
}

function fetchAdminRecords() {
  return callApi("GET", "/api/admin/records");
}

/* ---------------------------------------------------------
   5. 로그인 화면으로 보내기
   하위 폴더 없이 모두 같은 위치에 있으므로 파일명만 쓴다.
   --------------------------------------------------------- */
function goLogin() {
  window.location.href = "login.html";
}

/* 로그인이 필요한 화면 맨 위에서 부른다.
   토큰이 있는지만 보고 넘어가면, 서버가 다시 켜져 토큰이 풀렸을 때
   화면을 다 그린 뒤에야 튕긴다. 그래서 서버에 한 번 물어본다. */
function requireLogin() {
  if (isLoggedIn() === false) {
    goLogin();
    return false;
  }

  checkToken();
  return true;
}

async function checkToken() {
  const result = await callApi("GET", "/api/me");

  /* 서버에 닿지 못한 경우에는 로그아웃시키지 않는다.
     잠시 끊긴 것일 수 있고, 다음 요청에서 다시 확인된다. */
  if (result.ok === true) {
    saveLogin(getToken(), result.user);

    /* 머리말을 그리는 함수는 common.js 에 있다 */
    if (typeof drawUserBox === "function") {
      drawUserBox();
    }
  }
}
