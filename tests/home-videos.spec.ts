import { expect, test } from "@playwright/test";

const clips = [
  { id: "7640327046219975957", title: "Cobertores para motos lineales y mototaxis", thumbnail: /tiktok-cobertores\.webp/ },
  { id: "7669631573653835028", title: "Intermitentes", thumbnail: /tiktok-intermitentes\.webp/ },
] as const;

for (const { viewport, touch } of [
  { viewport: { width: 1440, height: 900 }, touch: false },
  { viewport: { width: 320, height: 740 }, touch: true },
]) {
  test.describe(touch ? "celular táctil" : "escritorio con teclado", () => {
    test.use({ viewport, hasTouch: touch, isMobile: touch, reducedMotion: "reduce" });

    test("cada clip monta su propio visor y cierra el anterior", async ({ page }, testInfo) => {
      const requests: string[] = [];
      await page.route("https://www.tiktok.com/player/v1/**", (route) => {
        requests.push(new URL(route.request().url()).pathname.split("/").at(-1)!);
        return route.fulfill({ contentType: "text/html", body: "<p>Visor de prueba</p>" });
      });

      await page.goto("/");
      const section = page.getByRole("region", { name: "Sama Biker en acción", exact: true });
      const cards = section.getByRole("listitem");
      const players = section.locator("iframe");
      const control = (title: string, action: "Reproducir" | "Detener" = "Reproducir") => (
        section.getByRole("button", { name: `${action}: ${title}`, exact: true })
      );

      await expect(players).toHaveCount(0);
      await expect(section.locator("[data-reveal-pending]")).toHaveCount(0);
      for (const [index, clip] of clips.entries()) {
        const cover = cards.nth(index).locator("img");
        await cover.scrollIntoViewIfNeeded();
        await expect(cover).toHaveAttribute("src", clip.thumbnail);
        await expect.poll(() => cover.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
        await expect(control(clip.title)).toHaveText("Reproducir");
        await expect(section.getByRole("link", { name: `Ver en TikTok: ${clip.title}` }))
          .toHaveAttribute("href", `https://www.tiktok.com/@sama.biker/video/${clip.id}`);
      }
      expect(requests).toEqual([]);
      await section.screenshot({ path: testInfo.outputPath("miniaturas.png") });

      const [first, second] = clips;
      const firstPlay = control(first.title);
      const coverBox = (await cards.first().locator("img").boundingBox())!;
      if (touch) await firstPlay.tap();
      else {
        await firstPlay.focus();
        await page.keyboard.press("Enter");
        await expect(control(first.title, "Detener")).toBeFocused();
      }

      const firstFrame = section.getByTitle(`Reproductor de TikTok: ${first.title}`, { exact: true });
      await expect(firstFrame).toHaveAttribute("src", `https://www.tiktok.com/player/v1/${first.id}?autoplay=1`);
      await expect(firstFrame.contentFrame().getByText("Visor de prueba")).toBeVisible();
      const original = await (await firstFrame.elementHandle())!.contentFrame();
      expect(original).not.toBeNull();
      const playerBox = (await firstFrame.boundingBox())!;
      expect(playerBox.width).toBeCloseTo(coverBox.width, 1);
      expect(playerBox.height).toBeCloseTo(coverBox.height, 1);
      expect(playerBox.width / playerBox.height).toBeCloseTo(9 / 16, 2);

      const secondPlay = control(second.title);
      if (touch) await secondPlay.tap();
      else {
        await secondPlay.focus();
        await page.keyboard.press("Space");
        await expect(control(second.title, "Detener")).toBeFocused();
      }
      await expect(players).toHaveCount(1);
      await expect(firstFrame).toHaveCount(0);
      await expect.poll(() => original!.isDetached()).toBe(true);
      const secondFrame = section.getByTitle(`Reproductor de TikTok: ${second.title}`, { exact: true });
      await expect(secondFrame).toHaveAttribute("src", `https://www.tiktok.com/player/v1/${second.id}?autoplay=1`);
      await expect(secondFrame.contentFrame().getByText("Visor de prueba")).toBeVisible();
      expect(requests).toEqual([first.id, second.id]);
      await expect(cards.first().locator("img")).toBeVisible();

      await control(second.title, "Detener").click();
      await expect(players).toHaveCount(0);
      await expect(control(second.title)).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
    });
  });
}
