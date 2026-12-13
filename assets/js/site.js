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
}

// On phones keep a compact contact action in the header beyond the hero.
const hero = document.querySelector(".hero");
if (hero && "IntersectionObserver" in window) {
  new IntersectionObserver(([entry]) => {
    header.classList.toggle("past-hero", entry.boundingClientRect.bottom <= 0);
  }).observe(hero);
}

const scrollTopButton = document.querySelector("[data-scroll-top]");
const HIDE_AFTER = 260;
let lastY = window.scrollY;
// Cross-page links start scrolling on the destination, which never saw the click.
let anchorScrolling = Boolean(location.hash);
let settleTimer;

const suppressAutoHide = () => {
  anchorScrolling = true;
  header?.classList.remove("is-hidden");
  clearTimeout(settleTimer);
  // The browser may wait for images or fonts before landing on the fragment.
  if (document.readyState === "complete") {
    settleTimer = setTimeout(() => {
      anchorScrolling = false;
    }, 160);
  }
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
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  scrollTopButton?.style.setProperty("--progress", scrollable > 0 ? Math.min(1, y / scrollable).toFixed(3) : "0");
};
updateHeader();
window.addEventListener("scroll", updateHeader, { passive: true });
window.addEventListener("resize", updateHeader);
if ("ResizeObserver" in window) {
  new ResizeObserver(updateHeader).observe(document.body);
}

document.addEventListener("click", (event) => {
  if (event.target.closest('a[href*="#"], [data-scroll-top]')) suppressAutoHide();
});

// Include history navigation, restored pages and direct changes to the URL.
window.addEventListener("pageshow", () => {
  if (location.hash || anchorScrolling) suppressAutoHide();
});
window.addEventListener("hashchange", suppressAutoHide);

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

scrollTopButton?.addEventListener("click", event => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Keyboard users (detail 0) continue from the top of the page; a mouse or touch click just scrolls,
  // without focusing (and revealing) the "skip to content" link.
  if (event.detail === 0) document.querySelector(".skip-link").focus({ preventScroll: true });
  else scrollTopButton.blur();
  window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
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
      // Swap the copy icon for a check mark for a moment.
      const use = copyEmail.querySelector("use");
      use?.setAttribute("href", "#icon-check");
      copyEmail.classList.add("is-copied");
      clearTimeout(copyEmail.resetTimer);
      copyEmail.resetTimer = setTimeout(() => {
        use?.setAttribute("href", "#icon-copy");
        copyEmail.classList.remove("is-copied");
      }, 1800);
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
      if (select.value) url.searchParams.set("topic", select.selectedOptions[0].dataset.translation || select.value);
      else url.searchParams.delete("topic");
      link.href = url.href;
    }
  }

  updateTopic();
  topicField.hidden = !select.value;
  select.addEventListener("change", updateTopic);
}

// With no site key configured the form only prepares a local draft.
// Keep the original email link free of personal details and available without JS.
const draftForm = document.querySelector("[data-email-draft]");
if (draftForm) {
  const emailLink = document.querySelector(".contact-email-actions a");
  const fallback = draftForm.querySelector("[data-draft-fallback]");
  const message = draftForm.elements.message;
  draftForm.addEventListener("input", () => { fallback.hidden = true; });
  draftForm.addEventListener("submit", event => {
    event.preventDefault();
    const draft = new URL(emailLink.href);
    const lines = ["email", "location"].map(name => {
      const field = draftForm.elements[name];
      return field.labels[0].textContent.trim() + ": " + field.value.trim();
    });
    const body = [...lines, "", message.value.trim()].join("\n");
    fallback.querySelector("textarea").value = draft.searchParams.get("subject") + "\n\n" + body;
    fallback.hidden = false;
    const url = draft.href + "&body=" + encodeURIComponent(body.replaceAll("\n", "\r\n"));
    // Long mailto URLs can be silently truncated by email clients.
    if (url.length <= 2000) window.location.href = url;
    else fallback.querySelector("textarea").focus();
  });
  draftForm.hidden = false;
}

const sendForm = document.querySelector("[data-contact-send]");
if (sendForm) {
  const button = sendForm.querySelector('button[type="submit"]');
  const label = button.querySelector("[data-sending]");
  const submitLabel = label.textContent;
  const icon = button.querySelector("use");
  const status = sendForm.querySelector('[role="status"]');
  const verification = sendForm.querySelector("[data-verification]");
  const script = document.createElement("script");
  let widget;
  const show = state => {
    const sending = state === "sending";
    const sent = state === "sent";
    button.dataset.state = state;
    button.disabled = sending || sent;
    button.setAttribute("aria-busy", String(sending));
    label.textContent = label.dataset[state] || submitLabel;
    icon.setAttribute("href", sending ? "#icon-loader-circle" : sent ? "#icon-check" : "#icon-arrow-up-right");
    status.textContent = sending ? label.textContent : status.dataset[state] || "";
    // Keep the submitted values intact until the Worker confirms acceptance.
    for (const name of ["email", "location", "message", "topic"]) {
      const field = sendForm.elements[name];
      if (field) field.disabled = sending;
    }
  };

  function renderVerification() {
    widget = window.turnstile.render(verification, {
      sitekey: verification.dataset.sitekey,
      action: "contact",
      appearance: "interaction-only",
      theme: "dark",
      size: verification.clientWidth < 300 ? "compact" : "flexible",
      "error-callback": () => { if (!button.disabled) show("verify"); },
      callback: () => {
        if (button.dataset.state === "verify") show("idle");
      },
    });
  }

  sendForm.addEventListener("input", event => {
    if (button.dataset.state !== "sent" || event.target.type === "hidden") return;
    show("idle");
    renderVerification();
  });

  sendForm.hidden = false;
  script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  script.onerror = () => show("verify");
  script.onload = renderVerification;
  document.head.append(script);

  sendForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (button.disabled) return;
    const body = new URLSearchParams(new FormData(sendForm));
    if (!body.get("cf-turnstile-response")) return show("verify");

    show("sending");
    try {
      const response = await fetch(sendForm.action, {
        method: "POST", body, credentials: "omit", redirect: "error", signal: AbortSignal.timeout(20000),
      });
      const result = await response.json();
      if (response.ok && result.ok === true) {
        for (const name of ["email", "location", "message"]) sendForm.elements[name].value = "";
        show("sent");
      } else if (response.status === 429) show("limited");
      else if (result.error === "challenge") show("verify");
      else if (result.error === "invalid") show("invalid");
      else show("failed");
    } catch {
      show("failed");
    }

    // Retry with a fresh token on failure. After success, wait for a new enquiry.
    if (button.dataset.state === "sent") {
      window.turnstile.remove(widget);
      widget = undefined;
    } else if (widget !== undefined) window.turnstile.reset(widget);
  });
}

// Collapsible sections (FAQ, contact process, article contents) open and close with a short
// height + fade animation. Without JS, or with reduced motion, they behave as native <details>.
// FAQ items keep their one-open-at-a-time behaviour: the native "name" grouping is handled
// here instead, so the item that closes can animate too.
{
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const groups = new Map();

  function setupDetails(details) {
    const summary = details.querySelector(":scope > summary");
    if (!summary) return;
    const group = details.getAttribute("name");
    if (group) {
      details.removeAttribute("name");
      if (!groups.has(group)) groups.set(group, []);
      groups.get(group).push(details);
    }
    let animation = null;
    let fades = [];

    function toggle(open) {
      const wasClosing = details.classList.contains("is-closing");
      if (open === (details.open && !wasClosing)) return;
      const start = details.offsetHeight;
      const children = [...details.children].filter(child => child !== summary);
      const opacity = children.map(child => details.open ? getComputedStyle(child).opacity : "0");
      if (animation) {
        animation.onfinish = null;
        animation.cancel();
        for (const fade of fades) fade.cancel();
      }
      details.classList.toggle("is-closing", !open);
      if (reduceMotion.matches || !details.animate) {
        details.style.overflow = "";
        details.open = open;
        details.classList.remove("is-closing");
        return;
      }
      // Measure the final height, then stay open while the animation runs.
      details.open = open;
      const end = details.offsetHeight;
      details.open = true;
      details.style.overflow = "hidden";
      animation = details.animate(
        { height: [start + "px", end + "px"] },
        { duration: 300, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" },
      );
      // Keep the content faded out until the closing height animation completes.
      fades = children.map((child, index) => child.animate(
        { opacity: [opacity[index], open ? 1 : 0] },
        { duration: 300, easing: "ease-out", fill: "forwards" },
      ));
      animation.onfinish = () => {
        details.open = open;
        details.classList.remove("is-closing");
        details.style.overflow = "";
        for (const fade of fades) fade.cancel();
        animation = null;
        fades = [];
      };
    }

    details.toggleAnimated = toggle;
    summary.addEventListener("click", event => {
      event.preventDefault();
      const open = !details.open || details.classList.contains("is-closing");
      if (open && group) {
        for (const other of groups.get(group)) if (other !== details && other.open) other.toggleAnimated(false);
      }
      toggle(open);
    });
  }

  document.querySelectorAll(".faq-list details, .contact-process, .article-contents").forEach(setupDetails);
}

// Light and dark theme. The <head> script has already applied the saved choice (or the system setting).
// A change is revealed as a circle growing from the control that was used (View Transitions API);
// without that API, or with reduced motion, the theme switches at once.
const siteTheme = (() => {
  const root = document.documentElement;
  const buttons = document.querySelectorAll("[data-theme-toggle]");
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  let transition;
  let state = root.dataset.theme === "dark" ? "dark" : "light";
  const current = () => state;
  const sync = () => buttons.forEach(button => button.setAttribute("aria-pressed", String(state === "dark")));
  const centre = element => {
    const box = element?.getBoundingClientRect();
    return box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : { x: innerWidth / 2, y: 0 };
  };

  function set(theme, source, from) {
    if (theme !== "dark" && theme !== "light") return;
    const changed = theme !== state;
    state = theme;
    const apply = () => {
      if (root.dataset.theme === state) return;
      root.dataset.theme = state;
      // Start only on a real change, after the old theme has been captured.
      if (motion.matches) {
        const icon = document.querySelector(state === "dark" ? ".theme-switch .icon-sun" : ".theme-switch .icon-moon");
        icon?.animate?.(
          [{ opacity: 0, transform: "rotate(-90deg) scale(0.6)" }, { opacity: 1, transform: "none" }],
          { duration: 420, easing: "cubic-bezier(0.3, 1.4, 0.5, 1)" },
        );
      }
    };
    transition?.skipTransition();
    if (changed) {
      if (document.startViewTransition && motion.matches) {
        const { x, y } = centre(from);
        const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        const next = document.startViewTransition(apply);
        transition = next;
        next.finished.then(() => { if (transition === next) transition = null; });
        next.ready.then(() => {
          if (transition !== next) return;
          root.animate(
            { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
            { duration: innerWidth <= 900 ? 540 : 700, easing: "cubic-bezier(0.3, 0.7, 0.2, 1)", pseudoElement: "::view-transition-new(root)" },
          );
        }).catch(() => { if (transition === next) apply(); });
      } else {
        apply();
      }
    }
    if (source === "switch") {
      try { localStorage.setItem("theme", theme); } catch (error) { /* private browsing */ }
    }
    sync();
    document.dispatchEvent(new CustomEvent("site-theme", { detail: { theme, source } }));
  }

  root.dataset.theme = state;
  sync();
  buttons.forEach(button => button.addEventListener("click", () => set(state === "dark" ? "light" : "dark", "switch", button)));
  return { set, current };
})();

// A scene sets the room controls together. Manual changes clear the preset.
const panel = document.querySelector("[data-home-panel]");
if (panel) {
  const visual = panel.closest(".hero-visual");
  const status = panel.querySelector(".scene-status");
  const controls = [...panel.querySelectorAll("[data-room-control]")];
  const scenes = [...panel.querySelectorAll("[data-scene]")];
  const presets = {
    morning: { lights: 72, climate: 21, security: true },
    cinema: { lights: 15, climate: 22, security: true },
    away: { lights: 0, climate: 17, security: true },
    night: { lights: 5, climate: 19, security: true },
  };
  const defaults = { ...presets.morning };
  const secure = panel.querySelector('[data-room="security"] [data-state]').textContent;
  let room = { ...defaults };

  function render(scene) {
    // Adjusting temperature or security clears the preset but keeps the lighting.
    if (scene) visual.dataset.lighting = scene;
    else if (!room.lights) visual.dataset.lighting = "away";
    else if (room.lights === defaults.lights) visual.dataset.lighting = "morning";
    scenes.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.scene === scene)));
    for (const control of controls) {
      const key = control.dataset.room;
      const value = room[key];
      const label = control.querySelector("[data-state]");
      control.setAttribute("aria-pressed", String(Boolean(value)));
      label.textContent = !value ? label.dataset.inactive :
        key === "security" ? secure : key === "lights" ? value + "%" : value + " °C";
    }
    const selected = scenes.find(button => button.dataset.scene === scene);
    status.textContent = [selected?.textContent.trim() || status.dataset.manual,
      ...controls.map(control => control.innerText.trim())].join(", ");
  }

  for (const button of scenes) {
    button.disabled = false;
    button.addEventListener("click", () => {
      const scene = button.dataset.scene;
      room = { ...presets[scene] };
      render(scene);
      siteTheme.set(scene === "morning" ? "light" : "dark", "panel", button);
    });
  }
  for (const button of controls) {
    button.disabled = false;
    button.addEventListener("click", () => {
      const key = button.dataset.room;
      room[key] = room[key] ? 0 : defaults[key];
      render(null);
      if (key === "lights") siteTheme.set(room.lights ? "light" : "dark", "panel", button);
    });
  }
  const initial = siteTheme.current() === "dark" ? "night" : "morning";
  room = { ...presets[initial] };
  render(initial);
  document.addEventListener("site-theme", event => {
    if (event.detail.source === "panel") return;
    room.lights = event.detail.theme === "light" ? defaults.lights : 0;
    render(null);
  });
}

// Everything is visible by default. Animate only items entering from below the
// first viewport, so a reload, deep link or keyboard jump never hides content.
if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const element = entry.target;
      observer.unobserve(element);
      if (entry.boundingClientRect.top < innerHeight / 2 || element.matches(":focus-within")) continue;
      element.classList.add("reveal");
      const finish = event => {
        if (event.target !== element || event.animationName !== "reveal") return;
        element.classList.remove("reveal");
        element.removeEventListener("animationend", finish);
        element.removeEventListener("animationcancel", finish);
      };
      element.addEventListener("animationend", finish);
      element.addEventListener("animationcancel", finish);
    }
  }, { rootMargin: "0px 0px 48px" });
  document.querySelectorAll([
    ".section-heading", ".services-section h2", ".journey-choice", ".project-card", ".bento-card",
    ".method-intro", ".method-steps li", ".journal-card", ".faq-intro", ".faq-list", ".cta-card",
    ".project-highlights li",
  ].join(",")).forEach(element => {
    if (element.getBoundingClientRect().top > innerHeight + 48) observer.observe(element);
  });
}
