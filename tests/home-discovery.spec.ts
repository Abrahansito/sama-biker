import { expect, test } from "@playwright/test";
import { catalogGroup, groupForProduct } from "../src/lib/catalog-groups";

test("las familias reconocen categorías actuales y fichas antiguas", () => {
  expect(groupForProduct({ category: "Cobertores", name: "Lona XL" })).toBe("cobertores");
  expect(groupForProduct({ category: "Repuestos", name: "Cobertor para mototaxi" })).toBe("cobertores");
  expect(groupForProduct({ category: "Indumentaria", name: "Faro neblinero LED" })).toBe("iluminacion");
  expect(groupForProduct({ category: "Iluminación LED", name: "Modelo XL" })).toBe("iluminacion");
  expect(groupForProduct({ category: "Candado", name: "Modelo XL" })).toBe("accesorios");
  expect(groupForProduct({ category: "Repuestos", name: "Pastillas de freno" })).toBeUndefined();
  expect(catalogGroup(["iluminacion", "accesorios"])).toBeUndefined();
});

test("las nuevas secciones se ven en escritorio y celular y mantienen sus enlaces", async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const categories = page.getByRole("region", { name: "Categorías", exact: true });
  const videos = page.getByRole("region", { name: "Sama Bikers en acción", exact: true });

  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(categories.getByRole("heading", { level: 3 })).toHaveText(["Cobertores", "Iluminación", "Accesorios"]);
    await expect(videos.getByRole("heading", { level: 3 })).toHaveText(["Cobertores para motos lineales y mototaxis", "Intermitentes"]);
    expect((await categories.boundingBox())!.y).toBeLessThan((await page.locator("#destacados").boundingBox())!.y);
    expect((await page.locator("#destacados").boundingBox())!.y).toBeLessThan((await videos.boundingBox())!.y);

    for (const [section, name] of [[categories, "categorias"], [videos, "videos"]] as const) {
      await section.scrollIntoViewIfNeeded();
      for (const img of await section.locator("img").all()) {
        await img.scrollIntoViewIfNeeded();
        await expect.poll(() => img.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
      }
      if (width !== 320) await section.screenshot({ path: testInfo.outputPath(`${name}-${width}.png`) });
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(await page.locator('iframe[src*="tiktok"]').count()).toBe(0);
  }

  const quote = categories.getByRole("link", { name: "Consultar cobertores por WhatsApp" });
  const quoteUrl = new URL((await quote.getAttribute("href"))!);
  expect(quoteUrl.origin + quoteUrl.pathname).toBe("https://wa.me/51950051321");
  expect(quoteUrl.searchParams.get("text")).toMatch(/cobertor.*moto lineal o mototaxi/);
  await expect(videos.getByRole("link", { name: /Ver en TikTok/ }).first()).toHaveAttribute("href", "https://www.tiktok.com/@sama.biker/video/7640327046219975957");
  await expect(videos.getByRole("link", { name: "Ver en TikTok: Intermitentes" })).toHaveAttribute("href", "https://www.tiktok.com/@sama.biker/video/7669631573653835028");
});

test("los enlaces de familia abren el catálogo filtrado y permiten limpiarlo", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });

  for (const [name, id, included, excluded] of [
    ["Iluminación", "iluminacion", "Faro neblinero LED", "Portacelular para moto"],
    ["Accesorios", "accesorios", "Portacelular para moto", "Faro neblinero LED"],
  ]) {
    await page.goto("/");
    await page.getByRole("link", { name: `Ver ${name.toLowerCase()}`, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/catalogo\\?grupo=${id}$`));

    const clear = page.getByRole("link", { name: `Quitar filtro de ${name}` });
    await expect(clear).toBeVisible();
    await expect(page.getByRole("heading", { name: included, exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: excluded, exact: true })).toHaveCount(0);
    await page.reload();
    await expect(clear).toBeVisible();
    await expect(page.getByRole("heading", { name: excluded, exact: true })).toHaveCount(0);

    await clear.click();
    await expect(page).toHaveURL(/\/catalogo$/);
    await expect(page.getByRole("heading", { name: excluded, exact: true })).toBeVisible();
  }
});
