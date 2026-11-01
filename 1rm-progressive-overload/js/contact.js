/* =========================================================
   contact.js - 문의 폼 입력값 검사
   담당 기능 : 이름·이메일·유형·내용을 검사하고
               잘못된 칸에 빨간 테두리와 안내 문구를 보여 준다.
   사용 문법 : 폼 이벤트, 문자열 메서드, 정규표현식, 조건문
   ========================================================= */

/* ---------------------------------------------------------
   1. 화면 요소 찾아 두기
   --------------------------------------------------------- */
var contactForm = document.getElementById("contactForm");
var clearBtn = document.getElementById("clearBtn");

var nameInput = document.getElementById("name");
var emailInput = document.getElementById("email");
var categorySelect = document.getElementById("category");
var messageInput = document.getElementById("message");

var nameError = document.getElementById("nameError");
var emailError = document.getElementById("emailError");
var categoryError = document.getElementById("categoryError");
var messageError = document.getElementById("messageError");

var successBox = document.getElementById("successBox");
var successText = document.getElementById("successText");

/* 이메일 형식을 검사할 규칙
   "@ 앞뒤에 공백이 아닌 글자가 있고, 뒤쪽에 점이 하나 있어야 한다" 는 뜻이다. */
var emailRule = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* ---------------------------------------------------------
   2. 오류 표시 / 해제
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
  /* trim() 으로 앞뒤 공백을 떼어 내고 검사한다 */
  var value = nameInput.value.trim();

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
  var value = emailInput.value.trim();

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
  var value = messageInput.value.trim();

  if (value === "") {
    setError(messageInput, messageError, "내용을 입력해 주세요.");
    return false;
  }
  if (value.length < 10) {
    setError(messageInput, messageError, "10자 이상 적어 주세요. (현재 " + value.length + "자)");
    return false;
  }

  clearError(messageInput, messageError);
  return true;
}

/* ---------------------------------------------------------
   4. 보내기를 눌렀을 때
   이 사이트는 서버가 없으므로 실제로 전송하지는 않는다.
   submit 의 기본 동작(페이지 새로고침)을 막고 검사만 한다.
   --------------------------------------------------------- */
contactForm.addEventListener("submit", function (event) {
  event.preventDefault();

  /* 네 항목을 모두 검사한다.
     && 를 쓰면 앞이 false 일 때 뒤를 건너뛰므로,
     모든 칸에 오류를 표시하도록 따로따로 호출한다. */
  var ok1 = checkName();
  var ok2 = checkEmail();
  var ok3 = checkCategory();
  var ok4 = checkMessage();

  if (ok1 && ok2 && ok3 && ok4) {
    successBox.style.display = "block";
    successText.textContent =
      nameInput.value.trim() + "님의 문의가 정상적으로 작성되었습니다. " +
      "이 사이트는 정적 웹사이트이므로 실제 전송은 이루어지지 않습니다.";
  } else {
    successBox.style.display = "none";
  }
});

/* ---------------------------------------------------------
   5. 입력하는 동안에도 바로바로 검사해 준다
   한 번 오류가 났던 칸은 고치는 즉시 빨간 표시가 사라진다.
   --------------------------------------------------------- */
nameInput.addEventListener("blur", checkName);
emailInput.addEventListener("blur", checkEmail);
categorySelect.addEventListener("change", checkCategory);
messageInput.addEventListener("input", function () {
  /* 이미 오류가 표시된 상태일 때만 다시 검사한다 */
  if (messageInput.classList.contains("error")) {
    checkMessage();
  }
});

/* ---------------------------------------------------------
   6. 지우기 버튼
   --------------------------------------------------------- */
clearBtn.addEventListener("click", function () {
  contactForm.reset();

  clearError(nameInput, nameError);
  clearError(emailInput, emailError);
  clearError(categorySelect, categoryError);
  clearError(messageInput, messageError);

  successBox.style.display = "none";
});
