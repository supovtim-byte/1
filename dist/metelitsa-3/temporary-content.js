// Generated from the legacy inline form only; shared chrome uses next-common.js.
{
const main = document.querySelector('.legacy-content');
if (main.querySelector('#appointment-form')) {
const phone = main.querySelector("#appointment-phone");
const phonePlaceholder = phone.placeholder;
const maskPrefix = main.querySelector("[data-mask-prefix]");
const maskTail = main.querySelector("[data-mask-tail]");

function parsePhone(raw) {
  const digits = raw.replace(/\D/g, "");
  if (raw.trimStart().startsWith("+7") || (digits.length >= 11 && /^[78]/.test(digits))) return digits.slice(1);
  return digits;
}

function formatPhone(digits) {
  const number = digits.slice(0, 10);
  if (!number) return "";
  const groups = [number.slice(0, 3), number.slice(3, 6), number.slice(6, 8), number.slice(8, 10)];
  return "+7 " + groups.filter(Boolean).join(" ");
}

function drawPhoneMask() {
  maskPrefix.textContent = phone.value || phonePlaceholder;
  maskTail.textContent = phone.value ? phonePlaceholder.slice(phone.value.length) : "";
}

phone.addEventListener("input", () => {
  const caret = phone.selectionStart;
  const raw = phone.value;
  const digitsBeforeCaret = parsePhone(raw.slice(0, caret)).length;
  phone.value = formatPhone(parsePhone(raw));
  if (caret < raw.length && phone.value) {
    const position = formatPhone(parsePhone(raw).slice(0, digitsBeforeCaret)).length;
    phone.setSelectionRange(Math.max(3, position), Math.max(3, position));
  }
  phone.setCustomValidity("");
  drawPhoneMask();
  updateAppointmentButton();
});
phone.addEventListener("focus", drawPhoneMask);
phone.addEventListener("invalid", () => {
  phone.setCustomValidity(phone.value ? "Введите десять цифр после +7." : "Введите номер телефона.");
});
drawPhoneMask();

const appointmentForm = main.querySelector("#appointment-form");
appointmentForm.addEventListener("submit", event => {
  event.preventDefault();
  document.querySelector("#appointment-dialog").showModal();
});
function updateAppointmentButton() {
  const consent = appointmentForm.querySelector('[name="consent"]');
  appointmentForm.querySelector("[type=submit]").disabled = !/^\+7 \d{3} \d{3} \d{2} \d{2}$/.test(phone.value) || !consent.checked;
}
appointmentForm.addEventListener("change", updateAppointmentButton);
window.addEventListener("pageshow", updateAppointmentButton);
updateAppointmentButton();


}
}
