/* =========================================================
   toast.js - 화면 아래에 잠깐 떴다 사라지는 알림
   버튼을 눌렀을 때 반응이 눈에 보이도록 한다.
   ========================================================= */

let toastTimer = null;

/* stay 를 true 로 주면 hideToast() 를 부를 때까지 사라지지 않는다 */
function showToast(message, kind, stay) {
  const toast = document.querySelector("#toast");

  if (toast === null) {
    return;
  }

  toast.textContent = message;
  toast.classList.remove("ok", "bad");

  if (kind !== undefined) {
    toast.classList.add(kind);
  }

  toast.classList.add("show");

  /* 알림이 연달아 뜨면 앞의 시간을 지우고 다시 센다 */
  clearTimeout(toastTimer);

  if (stay === true) {
    return;
  }

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2400);
}

function hideToast() {
  const toast = document.querySelector("#toast");

  if (toast !== null) {
    toast.classList.remove("show");
  }
}
