const header = document.querySelector("[data-header]");
const menuButton = document.querySelector("[data-menu-toggle]");
const menu = document.querySelector("[data-menu]");

if (menuButton && menu) {
  function setMenuOpen(open) {
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? menuButton.dataset.closeLabel : menuButton.dataset.openLabel);
    menu.classList.toggle("is-open", open);
    document.body.classList.toggle("menu-open", open);
  }

  menuButton.addEventListener("click", () => setMenuOpen(!menu.classList.contains("is-open")));
  menu.querySelectorAll("a").forEach(link => link.addEventListener("click", () => setMenuOpen(false)));
  document.addEventListener("pointerdown", event => {
    if (menu.classList.contains("is-open") && !header.contains(event.target)) setMenuOpen(false);
  });
  header.addEventListener("focusout", event => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenuOpen(false);
  });
  window.addEventListener("keydown", event => {
    if (event.key === "Escape" && menu.classList.contains("is-open")) {
      setMenuOpen(false);
      menuButton.focus();
    }
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 900 && menu.classList.contains("is-open")) setMenuOpen(false);
  });
  document.documentElement.classList.remove("no-js");
}

const scrollTopButton = document.querySelector("[data-scroll-top]");
const HIDE_AFTER = 260;
let lastY = window.scrollY;
let anchorScrolling = false;
let settleTimer;

const suppressAutoHide = () => {
  anchorScrolling = true;
  header?.classList.remove("is-hidden");
  clearTimeout(settleTimer);
  settleTimer = setTimeout(() => {
    anchorScrolling = false;
  }, 160);
};

const updateHeader = () => {
  const y = Math.max(0, window.scrollY);
  header?.classList.toggle("is-scrolled", y > 12);
  if (anchorScrolling) {
    suppressAutoHide();
    lastY = y;
  } else if (header && Math.abs(y - lastY) > 4) {
    const hide =
      y > lastY &&
      y > HIDE_AFTER &&
      !document.body.classList.contains("menu-open") &&
      !header.contains(document.activeElement);
    header.classList.toggle("is-hidden", hide);
    lastY = y;
  }
  scrollTopButton?.classList.toggle("is-visible", y > 600);
};
updateHeader();
window.addEventListener("scroll", updateHeader, { passive: true });

document.addEventListener("click", (event) => {
  if (event.target.closest('a[href*="#"], [data-scroll-top]')) suppressAutoHide();
});

["wheel", "touchmove"].forEach((type) =>
  window.addEventListener(
    type,
    () => {
      anchorScrolling = false;
      clearTimeout(settleTimer);
    },
    { passive: true },
  ),
);

window.addEventListener(
  "pointermove",
  (event) => {
    if (event.pointerType !== "mouse" || event.clientY > 90) return;
    header?.classList.remove("is-hidden");
  },
  { passive: true },
);

header?.addEventListener("focusin", () => header.classList.remove("is-hidden"));

scrollTopButton?.addEventListener("click", () => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelector(".skip-link").focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
});

document.querySelectorAll("[data-home-panel]").forEach(panel => {
  const sceneToggle = panel.querySelector("[data-scene-toggle]");
  const sceneLabel = panel.querySelector("[data-scene-label]");
  const activeScene = sceneLabel.textContent;
  const controls = panel.querySelectorAll("[data-room-control]");

  function setScene(active) {
    sceneToggle.setAttribute("aria-pressed", String(active));
    sceneToggle.classList.toggle("is-on", active);
    sceneLabel.textContent = active ? activeScene : sceneLabel.dataset.inactive;
  }

  function setControl(control, active) {
    const state = control.querySelector("[data-state]");
    control.setAttribute("aria-pressed", String(active));
    control.classList.toggle(control.dataset.activeClass, active);
    state.textContent = active ? state.dataset.active : state.dataset.inactive;
  }

  controls.forEach(control => {
    const state = control.querySelector("[data-state]");
    state.dataset.active = state.textContent;
    control.dataset.activeClass = control.classList.contains("is-secure") ? "is-secure" : "is-on";
    control.disabled = false;
    control.addEventListener("click", () => {
      setControl(control, control.getAttribute("aria-pressed") !== "true");
      setScene(false);
    });
  });
  sceneToggle.disabled = false;
  sceneToggle.addEventListener("click", () => {
    const active = sceneToggle.getAttribute("aria-pressed") !== "true";
    if (active) controls.forEach(control => setControl(control, true));
    setScene(active);
  });
});

const contents = document.querySelector(".article-contents");
if (contents) {
  const headings = document.querySelectorAll('[itemprop="articleBody"] :is(h2, h3)[id]');
  if (headings.length > 2) {
    const list = contents.querySelector("ol");
    headings.forEach(heading => {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = "#" + encodeURIComponent(heading.id);
      link.textContent = heading.textContent;
      item.append(link);
      list.append(item);
    });
    contents.hidden = false;
  }
}

const copyEmail = document.querySelector("[data-copy-email]");
if (copyEmail && navigator.clipboard?.writeText) {
  const actions = copyEmail.closest(".contact-email-actions");
  const email = new URL(actions.querySelector("a").href).pathname;
  const status = actions.querySelector('[role="status"]');
  copyEmail.hidden = false;
  copyEmail.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(email);
      status.textContent = status.dataset.copied;
    } catch {
      status.textContent = status.dataset.failed;
    }
  });
}

const topicField = document.querySelector("[data-enquiry-topic]");
if (topicField) {
  const select = topicField.querySelector("select");
  const emailLink = document.querySelector(".contact-email-actions a");
  const email = new URL(emailLink.href);
  const subject = email.searchParams.get("subject");
  const languageLinks = document.querySelectorAll("[data-language-link]");
  const initialTopic = new URLSearchParams(location.search).get("topic");
  if (Array.from(select.options).some(option => option.value === initialTopic)) select.value = initialTopic;

  function updateTopic() {
    const label = select.selectedOptions[0].textContent;
    email.search = "subject=" + encodeURIComponent(select.value ? subject + " · " + label : subject);
    emailLink.href = email.href;
    for (const link of languageLinks) {
      const url = new URL(link.href);
      if (select.value) url.searchParams.set("topic", select.value);
      else url.searchParams.delete("topic");
      link.href = url.href;
    }
  }

  updateTopic();
  topicField.hidden = false;
  select.addEventListener("change", updateTopic);
}
