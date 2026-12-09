const header = document.querySelector("[data-header]");
const navToggle = document.querySelector("[data-nav-toggle]");
const nav = document.querySelector("[data-nav]");

function setHeaderState() {
  if (!header || header.dataset.solid === "always") return;
  header.classList.toggle("is-solid", window.scrollY > 24);
}

function closeNav() {
  if (!header || !navToggle) return;
  header.classList.remove("is-open");
  navToggle.setAttribute("aria-expanded", "false");
}

setHeaderState();
window.addEventListener("scroll", setHeaderState, { passive: true });

navToggle?.addEventListener("click", () => {
  const open = header.classList.toggle("is-open");
  navToggle.setAttribute("aria-expanded", open ? "true" : "false");
});

nav?.addEventListener("click", (event) => {
  if (event.target.closest("a")) closeNav();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeNav();
});

const form = document.querySelector("[data-quote-form]");
const BOOKING_EMAIL = "toth.szaby@yahoo.com";
const WHATSAPP_PHONE = "40741770806";

function selectedChannel() {
  return form?.querySelector('input[name="channel"]:checked')?.value || "email";
}

function syncChannel() {
  if (!form) return;
  const channel = selectedChannel();
  form.classList.toggle("is-whatsapp", channel === "whatsapp");
  const email = form.querySelector('input[name="email"]');
  if (email) email.required = channel === "email";
  form.querySelectorAll("[data-channel-label]").forEach((label) => {
    label.hidden = label.dataset.channelLabel !== channel;
  });
}

function formatDate(value) {
  const [year, month, day] = String(value || "").split("-");
  if (!year || !month || !day) return "";
  return `${day}.${month}.${year}`;
}

function bookingMessage() {
  const data = new FormData(form);
  const type = form.querySelector('select[name="eventType"]');
  const typeLabel = type && type.value ? type.selectedOptions[0].textContent.trim() : "";
  const name = [data.get("firstName"), data.get("lastName")].map((part) => String(part || "").trim()).filter(Boolean).join(" ");
  const rows = [
    window.t("form.mail.intro"),
    "",
    name && `${window.t("form.mail.name")}: ${name}`,
    String(data.get("email") || "").trim() && `${window.t("form.email")}: ${String(data.get("email")).trim()}`,
    String(data.get("phone") || "").trim() && `${window.t("form.phone")}: ${String(data.get("phone")).trim()}`,
    formatDate(data.get("date")) && `${window.t("form.date")}: ${formatDate(data.get("date"))}`,
    typeLabel && `${window.t("form.type")}: ${typeLabel}`,
    String(data.get("location") || "").trim() && `${window.t("form.location")}: ${String(data.get("location")).trim()}`,
    String(data.get("message") || "").trim() && `${window.t("form.mail.note")}: ${String(data.get("message")).trim()}`,
  ];
  return rows.filter((row) => row !== false && row != null).join("\n");
}

function openBooking(channel, message) {
  if (channel === "whatsapp") {
    const url = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`;
    const opened = window.open(url, "_blank", "noopener");
    if (!opened) window.location.href = url;
    return;
  }

  const subject = encodeURIComponent(window.t("form.mail.subject"));
  const body = encodeURIComponent(message);
  window.location.href = `mailto:${BOOKING_EMAIL}?subject=${subject}&body=${body}`;
}

form?.addEventListener("change", (event) => {
  if (event.target.name === "channel") syncChannel();
});

form?.addEventListener("submit", (event) => {
  event.preventDefault();
  syncChannel();
  const fields = [...form.querySelectorAll("input, textarea, select")];
  let valid = true;

  fields.forEach((field) => {
    if (field.type === "radio") return;
    const wrap = field.closest(".field");
    if (!wrap) return;
    const message = wrap.querySelector(".field-error");
    const empty = field.type === "checkbox" ? !field.checked : !String(field.value).trim();
    const badEmail = field.type === "email" && field.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value);
    const showError = field.required && (empty || badEmail);

    wrap.classList.toggle("is-invalid", showError);
    if (message) {
      const kind = showError ? (badEmail ? "email" : "required") : "";
      message.dataset.error = kind;
      message.textContent = kind ? window.t(kind === "email" ? "error.email" : "error.required") : "";
    }
    if (showError) valid = false;
  });

  if (!valid) {
    form.querySelector(".is-invalid input, .is-invalid textarea, .is-invalid select")?.focus();
    return;
  }

  const channel = selectedChannel();
  openBooking(channel, bookingMessage());
  const note = form.querySelector("[data-form-note]");
  if (note) {
    const key = channel === "whatsapp" ? "form.noteWhatsapp" : "form.noteEmail";
    note.dataset.i18n = key;
    note.textContent = window.t(key);
    note.hidden = false;
  }
});

syncChannel();
