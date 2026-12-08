import { expect, test, type Page } from "@playwright/test";

type Reveal = { section: string; index: number; start: number; end: number };

declare global {
  interface Window { homeRevealEvents: Reveal[] }
}

async function observeReveals(page: Page) {
  await page.addInitScript(() => {
    window.homeRevealEvents = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      const animation = animate.call(this, frames, options);
      const section = this.closest("section[aria-labelledby]");
      const title = section?.getAttribute("aria-labelledby");
      const hasOpacity = Array.isArray(frames) ? frames.some((frame) => "opacity" in frame) : frames && "opacity" in frames;
      if (section && title && hasOpacity && this.matches("[data-reveal-heading], [data-reveal-list] > *, [data-reveal-item]")) {
        const items = Array.from(section.querySelectorAll("[data-reveal-list] > *, [data-reveal-item]"));
        const timing = animation.effect!.getTiming();
        const start = performance.now() + (timing.delay ?? 0);
        window.homeRevealEvents.push({ section: title, index: items.indexOf(this), start, end: start + Number(timing.duration) });
      }
      return animation;
    };
  });
}

function eventsFor(page: Page, id: string) {
  return page.evaluate((section) => window.homeRevealEvents.filter((event) => event.section === section), id);
}

async function scrollToHeading(page: Page, id: string) {
  await page.locator(`#${id}`).evaluate((heading) => {
    window.scrollTo({ top: heading.getBoundingClientRect().top + window.scrollY - 96, behavior: "instant" });
  });
}

test("Motion muestra primero el título y escalona las tarjetas una vez por visita", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await observeReveals(page);
  await page.goto("/");
  await expect(page.locator("[data-reveal-heading][data-reveal-pending]")).toHaveCount(4);

  for (const id of ["category-title", "featured-title", "videos-title", "special-title"]) {
    const section = page.locator(`section[aria-labelledby="${id}"]`);
    const itemCount = await section.locator("[data-reveal-list] > *, [data-reveal-item]").count();
    await scrollToHeading(page, id);
    await expect.poll(async () => (await eventsFor(page, id)).map(({ index }) => index))
      .toEqual([-1, ...Array.from({ length: itemCount }, (_, index) => index)]);

    const events = await eventsFor(page, id);
    expect(events[1].start).toBeGreaterThanOrEqual(events[0].end - 5);
    for (let i = 2; i < events.length; i++) expect(events[i].start - events[i - 1].start).toBeGreaterThanOrEqual(95);
    await expect(section.locator("[data-reveal-pending]")).toHaveCount(0);
  }

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await scrollToHeading(page, "category-title");
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  expect((await eventsFor(page, "category-title")).length).toBe(4);
});

test("en móvil la segunda tarjeta de video espera a entrar en pantalla", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 740 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await observeReveals(page);
  await page.goto("/");
  const cards = page.locator('section[aria-labelledby="videos-title"] [data-reveal-list] > *');
  await expect(cards.last()).toHaveAttribute("data-reveal-pending", "");
  await scrollToHeading(page, "videos-title");
  await expect.poll(async () => (await eventsFor(page, "videos-title")).map(({ index }) => index)).toEqual([-1, 0]);
  await expect(cards.last()).not.toBeInViewport();
  await expect(cards.last()).toHaveAttribute("data-reveal-pending", "");
  await cards.last().scrollIntoViewIfNeeded();
  await expect.poll(async () => (await eventsFor(page, "videos-title")).map(({ index }) => index)).toEqual([-1, 0, 1]);
  await expect(cards.last()).not.toHaveAttribute("data-reveal-pending", "");
});

test("el contenido está visible sin animaciones cuando se pide movimiento reducido", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await observeReveals(page);
  await page.goto("/");
  await scrollToHeading(page, "videos-title");
  await expect(page.locator("[data-reveal-pending]")).toHaveCount(0);
  await expect(page.locator('section[aria-labelledby="videos-title"] [data-reveal-list] > *').first()).toHaveCSS("opacity", "1");
  expect(await page.evaluate(() => window.homeRevealEvents)).toEqual([]);
});

test("activar movimiento reducido cancela las entradas pendientes", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await observeReveals(page);
  await page.goto("/");
  await expect(page.locator('section[aria-labelledby="category-title"] [data-reveal-heading]')).toHaveAttribute("data-reveal-pending", "");
  await scrollToHeading(page, "category-title");
  await expect.poll(async () => (await eventsFor(page, "category-title")).length).toBeGreaterThan(0);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator("[data-reveal-pending]")).toHaveCount(0);
  await expect(page.locator('section[aria-labelledby="category-title"] [data-reveal-list] > *').last()).toHaveCSS("opacity", "1");
  const events = await page.evaluate(() => window.homeRevealEvents.length);
  await scrollToHeading(page, "featured-title");
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  expect(await page.evaluate(() => window.homeRevealEvents.length)).toBe(events);
});

test.describe("sin JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("los títulos y enlaces de la portada no quedan ocultos", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("[data-reveal-pending]")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Categorías" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Ver iluminación" })).toHaveCSS("opacity", "1");
    await expect(page.getByRole("link", { name: "Ver en TikTok: Intermitentes" })).toBeVisible();
  });
});
