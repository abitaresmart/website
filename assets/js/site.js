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
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  scrollTopButton?.style.setProperty("--progress", scrollable > 0 ? Math.min(1, y / scrollable).toFixed(3) : "0");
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
      if (select.value) url.searchParams.set("topic", select.value);
      else url.searchParams.delete("topic");
      link.href = url.href;
    }
  }

  updateTopic();
  topicField.hidden = false;
  select.addEventListener("change", updateTopic);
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

    function toggle(open) {
      if (open === details.open && !details.classList.contains("is-closing")) return;
      const start = details.offsetHeight;
      if (animation) {
        animation.oncancel = null;
        animation.cancel();
      }
      details.classList.toggle("is-closing", !open);
      if (reduceMotion.matches) {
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
      for (const child of details.children) {
        if (child !== summary) child.animate({ opacity: open ? [0, 1] : [1, 0] }, { duration: open ? 300 : 180, easing: "ease-out" });
      }
      animation.onfinish = () => {
        details.open = open;
        details.classList.remove("is-closing");
        details.style.overflow = "";
        animation = null;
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
    const apply = () => { root.dataset.theme = theme; };
    if (changed) {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (document.startViewTransition && !calm) {
        const { x, y } = centre(from);
        const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        document.startViewTransition(apply).ready.then(() => {
          root.animate(
            { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
            { duration: 700, easing: "cubic-bezier(0.3, 0.7, 0.2, 1)", pseudoElement: "::view-transition-new(root)" },
          );
        }).catch(apply);
      } else {
        apply();
      }
    }
    try { localStorage.setItem("theme", theme); } catch (error) { /* private mode: keep it for this page only */ }
    sync();
    document.dispatchEvent(new CustomEvent("site-theme", { detail: { theme, source } }));
  }

  root.dataset.theme = state;
  sync();
  buttons.forEach(button => button.addEventListener("click", () => set(state === "dark" ? "light" : "dark", "switch", button)));
  return { set, current };
})();

// Hero demo widget: the scene switch and the three room tiles behave like a small home app.
// The Luci tile also drives the site: lights off makes the website go dark, lights on brings it back.
{
  const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll("[data-home-panel]").forEach(panel => {
    const sceneToggle = panel.querySelector("[data-scene-toggle]");
    const sceneLabel = panel.querySelector("[data-scene-label]");
    const activeScene = sceneLabel.textContent;
    const controls = [...panel.querySelectorAll("[data-room-control]")];
    const lights = panel.querySelector('[data-room="lights"]');

    function swapText(element, text, animate = true) {
      if (element.textContent === text) return;
      element.textContent = text;
      if (animate && !calm()) element.animate({ opacity: [0, 1], transform: ["translateY(6px)", "none"] }, { duration: 260, easing: "ease-out" });
    }

    const isOn = control => control.getAttribute("aria-pressed") === "true";

    function setScene(active, animate = true) {
      sceneToggle.setAttribute("aria-pressed", String(active));
      sceneToggle.classList.toggle("is-on", active);
      swapText(sceneLabel, active ? activeScene : sceneLabel.dataset.inactive, animate);
    }

    function setControl(control, active, { animate = true, fromTheme = false } = {}) {
      const state = control.querySelector("[data-state]");
      control.setAttribute("aria-pressed", String(active));
      control.classList.toggle(control.dataset.activeClass, active);
      swapText(state, active ? state.dataset.active : state.dataset.inactive, animate);
      if (control === lights && !fromTheme) siteTheme.set(active ? "light" : "dark", "panel", control);
    }

    controls.forEach(control => {
      const state = control.querySelector("[data-state]");
      state.dataset.active = state.textContent;
      control.dataset.activeClass = control.classList.contains("is-secure") ? "is-secure" : "is-on";
      control.disabled = false;
      control.addEventListener("click", () => {
        setControl(control, !isOn(control));
        setScene(controls.every(isOn));
      });
    });

    sceneToggle.disabled = false;
    sceneToggle.addEventListener("click", () => {
      const active = !isOn(sceneToggle);
      setScene(active);
      // A scene switches the rooms one after another, like a real system.
      controls.forEach((control, index) => {
        if (calm()) setControl(control, active);
        else setTimeout(() => setControl(control, active), 90 * index);
      });
    });

    // Keep the Luci tile in step with the theme (saved choice, system setting or the header switch).
    function followTheme(theme, animate) {
      if (!lights) return;
      const on = theme === "light";
      if (isOn(lights) !== on) setControl(lights, on, { animate, fromTheme: true });
      setScene(controls.every(isOn), animate);
    }
    followTheme(siteTheme.current(), false);
    document.addEventListener("site-theme", event => {
      if (event.detail.source !== "panel") followTheme(event.detail.theme, true);
    });
  });
}

// Scroll reveal: headings and cards fade and rise once as they enter the screen.
{
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce && "IntersectionObserver" in window) {
    const groups = [
      ".section-heading", ".services-section h2", ".journey-choice", ".project-card", ".bento-card",
      ".method-intro", ".method-steps li", ".journal-card", ".faq-intro", ".faq-list", ".cta-card",
      ".page-hero .container", ".contact-card", ".service-intro", ".service-detail .prose", ".project-highlights li",
    ];
    const targets = document.querySelectorAll(groups.join(","));
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const element = entry.target;
        element.classList.add("is-visible");
        observer.unobserve(element);
        // Hand transitions back to the element's own styles once the reveal is done.
        const done = event => {
          if (event.target !== element || event.propertyName !== "transform") return;
          element.removeEventListener("transitionend", done);
          element.classList.remove("reveal", "is-visible");
          element.style.removeProperty("--reveal-delay");
        };
        element.addEventListener("transitionend", done);
      }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    targets.forEach(element => {
      const siblings = [...element.parentElement.children].filter(child => child.matches(groups.join(",")));
      const index = Math.max(0, siblings.indexOf(element));
      element.style.setProperty("--reveal-delay", Math.min(index, 4) * 90 + "ms");
      element.classList.add("reveal");
      observer.observe(element);
    });
  }
}
