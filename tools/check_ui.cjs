// Run against a served production Jekyll build. CI supplies Playwright and Chrome.
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

async function checkPage(page, path, width) {
  const response = await page.goto(path);
  assert.equal(response.status(), 200, path);
  await page.evaluate(() => document.fonts.ready);
  const state = await page.evaluate(() => {
    const heading = document.querySelector("main h1");
    return {
      heading: heading?.innerText.trim(),
      ink: getComputedStyle(document.documentElement).getPropertyValue("--color-ink").trim(),
      width: document.documentElement.scrollWidth,
      viewport: document.documentElement.clientWidth,
    };
  });
  assert.ok(state.heading, path);
  assert.equal(state.ink.toLowerCase(), "#0b211f", path);
  assert.ok(state.width <= state.viewport + 1, path + " overflows at " + width + "px");

  if (path.endsWith("/brand/")) {
    const sample = page.locator(".brand-guide-grid > .project-card");
    const adjacent = page.locator(".brand-guide-grid > .journal-card");
    const first = await sample.boundingBox();
    const second = await adjacent.boundingBox();
    assert.ok(first && second, path + " missing a component");
    if (width > 680) assert.ok(Math.abs(first.y - second.y) < 2, path + " misaligned examples");
    else assert.ok(second.y >= first.y + first.height, path + " overlapping examples");
  }
  if (path.endsWith("/journal/") || path === "/blog/") {
    const cards = page.locator(".journal-list .journal-card");
    assert.ok(await cards.count(), path + " empty Journal");
    assert.equal(await cards.count(), await cards.filter({ visible: true }).count(), path);
  }
}

async function run() {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const width of [360, 768, 1280]) {
      const page = await browser.newPage({
        baseURL: "http://127.0.0.1:4000",
        viewport: { width, height: 900 },
        reducedMotion: "reduce",
      });
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      for (const path of ["/", "/en/", "/brand/", "/en/brand/", "/blog/", "/en/journal/",
        "/soluzioni/casa-esistente/", "/en/services/existing-home/",
        "/soluzioni/ristrutturazione/", "/en/services/renovation/", "/contatti/", "/en/contact/", "/chi-siamo/", "/en/about/", "/privacy/", "/en/privacy/",
        "/termini/", "/en/terms/", "/404.html", "/progetti/", "/en/projects/",
        "/progetti/quadro-giornata-di-casa/", "/en/projects/a-frame-for-the-family-day/", "/blog/guida-introduttiva-ad-apple-homekit/",
        "/blog/come-utilizzare-routine-alexa/", "/blog/proteggere-la-tua-casa-intelligente/",
        "/en/journal/getting-started-with-apple-home/", "/en/journal/make-more-of-alexa-routines/",
        "/en/journal/protect-your-smart-home/"]) {
        await checkPage(page, path, width);
      }
      await page.goto("/en/");
      await page.locator('.journey-list a[href="/en/services/renovation/"]').click();
      const email = new URL(await page.locator(".contact-email-actions a").getAttribute("href"));
      assert.match(email.searchParams.get("subject"), /renovation/i);
      await page.goto("/contatti/?topic=lighting");
      const topic = page.locator("[data-enquiry-topic] select");
      assert.equal(await topic.inputValue(), "lighting");
      await topic.selectOption("control");
      await page.locator("[data-language-link]").last().click();
      assert.equal(await topic.inputValue(), "control");
      await page.goto("/en/");
      const scene = page.locator("[data-scene-toggle]");
      const light = page.locator("[data-room-control]").first();
      const theme = () => page.evaluate(() => document.documentElement.dataset.theme);
      await light.click();
      assert.equal(await scene.getAttribute("aria-pressed"), "false");
      assert.equal(await light.locator("[data-state]").textContent(), "0%");
      assert.equal(await theme(), "dark", "lights off should switch the site to dark");
      await scene.click();
      assert.equal(await light.locator("[data-state]").textContent(), "72%");
      assert.equal(await theme(), "light", "the scene should switch the site back to light");
      await page.locator("[data-theme-toggle]").first().evaluate(button => button.click());
      assert.equal(await theme(), "dark");
      assert.equal(await light.locator("[data-state]").textContent(), "0%");
      await page.locator("[data-theme-toggle]").first().evaluate(button => button.click());
      assert.equal(await theme(), "light");
      await page.goto("/en/brand/");
      await page.locator(".faq-list summary").last().click();
      assert.ok(await page.locator(".faq-list details").last().evaluate(detail => detail.open));
      await page.goto("/en/journal/getting-started-with-apple-home/");
      const contents = page.locator(".article-contents");
      await contents.locator("summary").click();
      const sectionLink = contents.locator("a").first();
      const fragment = await sectionLink.getAttribute("href");
      await sectionLink.click();
      assert.equal(new URL(page.url()).hash, fragment);
      await page.goto("/");
      if (width <= 900) {
        const toggle = page.locator("[data-menu-toggle]");
        await toggle.click();
        await page.locator('[data-menu] a[href="/blog/"]').click();
        assert.equal(new URL(page.url()).pathname, "/blog/");
      }
      assert.deepEqual(errors, []);
      await page.close();
    }
    const plain = await browser.newPage({
      baseURL: "http://127.0.0.1:4000",
      viewport: { width: 360, height: 800 },
      javaScriptEnabled: false,
    });
    await plain.goto("/brand/");
    assert.ok(await plain.locator('[data-menu] a[href="/blog/"]').isVisible());
    assert.ok(await plain.locator(".project-card").isVisible());
    await plain.close();
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
