/* =========================================================
   contact.js - 문의 폼 입력값 검사
   담당 기능 : 이름·이메일·유형·내용을 검사하고
               잘못된 칸에 빨간 테두리와 안내 문구를 보여 준다.
   사용 강의 : 05 DOM / 06 이벤트 / 07 preventDefault
               10 문자열과 정규표현식
   ========================================================= */

/* ---------------------------------------------------------
   1. 화면 요소 찾아 두기
   --------------------------------------------------------- */
const contactForm = document.querySelector("#contactForm");
const clearBtn = document.querySelector("#clearBtn");

const nameInput = document.querySelector("#name");
const emailInput = document.querySelector("#email");
const categorySelect = document.querySelector("#category");
const messageInput = document.querySelector("#message");

const nameError = document.querySelector("#nameError");
const emailError = document.querySelector("#emailError");
const categoryError = document.querySelector("#categoryError");
const messageError = document.querySelector("#messageError");

const successBox = document.querySelector("#successBox");
const successText = document.querySelector("#successText");

/* 이메일 형식을 검사할 규칙 (10 정규표현식)
   "@ 앞뒤에 공백이 아닌 글자가 있고, 뒤쪽에 점이 하나 있어야 한다" 는 뜻이다. */
const emailRule = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* ---------------------------------------------------------
   2. 오류 표시 / 해제 (05 classList)
   --------------------------------------------------------- */
function setError(input, errorBox, message) {
  input.classList.add("error");
  errorBox.textContent = message;
}

function clearError(input, errorBox) {
  input.classList.remove("error");
  errorBox.textContent = "";
}

/* ---------------------------------------------------------
   3. 항목별 검사 함수
   각 함수는 올바르면 true, 아니면 false 를 돌려준다.
   --------------------------------------------------------- */
function checkName() {
  /* trim() 으로 앞뒤 공백을 떼어 내고 검사한다 (10) */
  const value = nameInput.value.trim();

  if (value === "") {
    setError(nameInput, nameError, "이름을 입력해 주세요.");
    return false;
  }
  if (value.length < 2) {
    setError(nameInput, nameError, "이름은 2자 이상이어야 합니다.");
    return false;
  }

  clearError(nameInput, nameError);
  return true;
}

function checkEmail() {
  const value = emailInput.value.trim();

  if (value === "") {
    setError(emailInput, emailError, "이메일을 입력해 주세요.");
    return false;
  }
  if (emailRule.test(value) === false) {
    setError(emailInput, emailError, "이메일 형식이 올바르지 않습니다. 예) name@example.com");
    return false;
  }

  clearError(emailInput, emailError);
  return true;
}

function checkCategory() {
  if (categorySelect.value === "") {
    setError(categorySelect, categoryError, "문의 유형을 선택해 주세요.");
    return false;
  }

  clearError(categorySelect, categoryError);
  return true;
}

function checkMessage() {
  const value = messageInput.value.trim();

  if (value === "") {
    setError(messageInput, messageError, "내용을 입력해 주세요.");
    return false;
  }
  if (value.length < 10) {
    setError(messageInput, messageError, `10자 이상 적어 주세요. (현재 ${value.length}자)`);
    return false;
  }

  clearError(messageInput, messageError);
  return true;
}

/* ---------------------------------------------------------
   4. 보내기를 눌렀을 때 (07 preventDefault)
   이 사이트는 서버가 없으므로 실제로 전송하지는 않는다.
   submit 의 기본 동작(페이지 새로고침)을 막고 검사만 한다.
   --------------------------------------------------------- */
contactForm.addEventListener("submit", (e) => {
  e.preventDefault();

  /* 네 항목을 각각 검사한다.
     모든 칸에 오류를 표시해야 하므로 따로따로 호출한 뒤 결과를 모은다. */
  const ok1 = checkName();
  const ok2 = checkEmail();
  const ok3 = checkCategory();
  const ok4 = checkMessage();

  if (ok1 && ok2 && ok3 && ok4) {
    successBox.classList.add("show");
    successText.textContent =
      `${nameInput.value.trim()}님의 문의가 정상적으로 작성되었습니다. ` +
      "이 사이트는 정적 웹사이트이므로 실제 전송은 이루어지지 않습니다.";
  } else {
    successBox.classList.remove("show");
  }
});

/* ---------------------------------------------------------
   5. 입력하는 동안에도 바로바로 검사해 준다 (06 이벤트)
   --------------------------------------------------------- */
nameInput.addEventListener("blur", checkName);
emailInput.addEventListener("blur", checkEmail);
categorySelect.addEventListener("change", checkCategory);

messageInput.addEventListener("input", () => {
  /* 이미 오류가 표시된 상태일 때만 다시 검사한다 (05 contains) */
  if (messageInput.classList.contains("error")) {
    checkMessage();
  }
});

/* ---------------------------------------------------------
   6. 지우기 버튼
   폼의 reset() 은 수업에서 다루지 않았으므로
   각 칸의 value 를 직접 비운다. (05 폼 다루기)
   --------------------------------------------------------- */
clearBtn.addEventListener("click", () => {
  nameInput.value = "";
  emailInput.value = "";
  categorySelect.value = "";
  messageInput.value = "";

  clearError(nameInput, nameError);
  clearError(emailInput, emailError);
  clearError(categorySelect, categoryError);
  clearError(messageInput, messageError);

  successBox.classList.remove("show");
});
