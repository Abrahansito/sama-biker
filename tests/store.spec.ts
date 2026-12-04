import { expect, test, type Page } from "@playwright/test";

async function expectNoOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
}

test("el panel tiene estilo propio y protege la edición sin una sesión de administrador", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/admin?nuevo=1");
  await expect(page.getByRole("heading", { name: "Administración", exact: true })).toBeVisible();
  await expect(page.getByRole("main")).toHaveCSS("background-color", "rgb(244, 245, 248)");
  await expect(page.locator(".site-header, .site-footer")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Guardar producto" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Productos", exact: true })).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expectNoOverflow(page);
  await page.screenshot({ path: testInfo.outputPath("admin-acceso-movil.png") });
  await page.getByRole("link", { name: "Volver a la tienda" }).click();
  await expect(page.locator(".site-header")).toBeVisible();
});

test("los accesos al chat muestran el icono en todas las vistas", async ({ page }) => {
  await page.route("https://www.google.com/maps**", (route) => route.fulfill({ body: "Mapa" }));
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 844 });
    for (const path of ["/", "/catalogo", "/producto/faro-neblinero", "/contacto"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(await page.locator("body").innerText()).not.toMatch(/whats\s*app/i);
      const links = page.locator('a[href^="https://wa.me/"]');
      expect(await links.count()).toBeGreaterThan(1);
      for (const link of await links.all()) {
        await expect(link.locator('svg[data-icon="whatsapp"]')).toBeVisible();
        await expect(link).toHaveAccessibleName(/WhatsApp/);
      }
      if (path === "/contacto") {
        const submit = page.getByRole("button", { name: "Abrir chat por WhatsApp" });
        await expect(submit.locator('svg[data-icon="whatsapp"]')).toBeVisible();
        await expect(submit).toHaveText("Abrir chat");
      }
    }
  }
});

test("el fondo móvil mantiene el oscurecimiento al cambiar de escena y bajar", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const video = page.locator(".hero-video");
  const media = page.locator(".hero-media");
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.currentTime)).toBeGreaterThan(0);
  await expect(media).toHaveCSS("z-index", "0");
  await expect(page.locator(".hero-copy")).toHaveCSS("z-index", "1");
  for (const time of [1, 3, 5]) {
    await video.evaluate((element: HTMLVideoElement, target) => {
      element.pause();
      if (Math.abs(element.currentTime - target) < .01) return;
      return new Promise<void>((resolve) => {
        element.addEventListener("seeked", () => resolve(), { once: true });
        element.currentTime = target;
      });
    }, time);
    await expect(media).toHaveCSS("filter", "brightness(0.16)");
  }
  await page.evaluate(() => window.scrollTo(0, 100));
  await expect(page.getByRole("banner")).toHaveClass(/site-header--solid/);
  await expect(page.getByRole("banner")).toHaveCSS("backdrop-filter", "none");
  await expect(media).toHaveCSS("filter", "brightness(0.16)");

  await page.setViewportSize({ width: 1280, height: 844 });
  await expect(media).toHaveCSS("filter", "brightness(0.24)");
});

test("filtros y botones responden sin animar cuando se pide movimiento reducido", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/catalogo");
  const panel = page.locator(".catalog-results-content");
  await panel.evaluate((element: HTMLElement) => {
    const animate = element.animate.bind(element);
    let updates = 0;
    element.animate = (...args) => {
      element.dataset.animatedUpdates = String(++updates);
      return animate(...args);
    };
  });

  const whatsapp = page.getByRole("link", { name: "Consultar Candado para moto por WhatsApp" });
  await expect(whatsapp).toHaveText("");
  await expect(whatsapp).toHaveCSS("border-radius", "50%");
  await expect(whatsapp.locator("svg")).toBeVisible();
  await expect.poll(() => page.locator(".whatsapp-card-button").evaluateAll((buttons) => buttons.filter((button) => {
    const price = button.previousElementSibling!.getBoundingClientRect();
    const icon = button.getBoundingClientRect();
    return icon.width === 44 && icon.height === 44 && price.top >= icon.top && price.bottom <= icon.bottom;
  }).length)).toBe(4);
  await expectNoOverflow(page);

  const filters = page.getByRole("button", { name: "Mostrar filtros" });
  await filters.click();
  await expect(page.getByRole("button", { name: "Ocultar filtros" })).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("checkbox", { name: "Candado" }).check();
  await expect(page.getByRole("status")).toHaveText("1 producto");
  await expect(panel).toHaveAttribute("data-animated-updates", "1");
  await expect(whatsapp).toBeVisible();

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Limpiar filtros" }).click();
  await expect(page.getByRole("status")).toHaveText("4 productos");
  await expect(panel).toHaveAttribute("data-animated-updates", "1");
  await expectNoOverflow(page);
});

test("navbar coherente en Inicio, Catálogo, Producto y Contacto", async ({ page }) => {
  await page.route("https://www.google.com/maps**", (route) => route.fulfill({ body: "Mapa" }));

  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    const header = page.getByRole("banner");
    const logo = header.getByRole("link", { name: "Sama Bikers, inicio" });
    const control = viewport.width > 760
      ? header.getByRole("link", { name: "Cotizar ahora" })
      : header.getByRole("button", { name: "Abrir menú" });
    const geometry = async () => {
      await page.evaluate(() => document.fonts.ready);
      return [await header.boundingBox(), await logo.boundingBox(), await control.boundingBox(),
        await control.evaluate((element) => getComputedStyle(element).transform)];
    };

    await page.goto("/");
    await expect(header).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    const home = await geometry();

    for (const path of ["/catalogo", "/producto/faro-neblinero", "/contacto"]) {
      await page.goto(path);
      await expect(header).toHaveClass(/site-header--solid/);
      expect(await geometry()).toEqual(home);
      const heading = (await page.getByRole("heading", { level: 1 }).boundingBox())!;
      expect(heading.y).toBeGreaterThan((await header.boundingBox())!.height);
    }
  }
});

test("inicio estable en primera visita y recarga sin caché", async ({ page }, testInfo) => {
  await page.route("**/*.woff2", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 700));
    await route.continue();
  });
  await page.route("**/video/moto-hero.mp4", (route) => route.abort());

  for (const visit of ["primera-visita", "recarga"]) {
    if (visit === "recarga") await page.reload();
    else await page.goto("/");

    const video = page.locator(".hero-video");
    await expect(video).toHaveAttribute("poster", "/imagen/inicio-poster.jpg");
    await expect(page.locator(".hero-media")).toHaveCSS("filter", "brightness(0.24)");
    await expect(page.locator('link[rel="preload"][as="font"]')).toHaveCount(2);
    await expect.poll(() => page.evaluate(() => {
      const fonts = ["#hero-title", "body"].map((selector) =>
        getComputedStyle(document.querySelector(selector)!).fontFamily.split(",")[0].replace(/["']/g, "").trim(),
      );
      return fonts.every((family) => Array.from(document.fonts).some((font) =>
        font.family.replace(/["']/g, "") === family && font.status === "loaded" && font.display === "block",
      ));
    })).toBe(true);
    await expect.poll(() => video.evaluate(async (element: HTMLVideoElement) => {
      const poster = new Image();
      poster.src = element.poster;
      await poster.decode();
      return poster.naturalWidth;
    })).toBeGreaterThan(0);
    await page.screenshot({ path: testInfo.outputPath(`${visit}.png`) });
  }

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".hero-video")).toBeHidden();
  await expect(page.locator(".hero-media")).toHaveCSS("background-image", /inicio-poster\.jpg/);
});

test("inicio, catálogo y consulta de un producto", async ({ page, baseURL }, testInfo) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("SAMA BIKERS");
  const header = page.getByRole("banner");
  await expect(header.getByRole("navigation", { name: "Navegación principal" })).toBeVisible();
  await expect(header).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(header).toHaveCSS("border-bottom-color", "rgba(0, 0, 0, 0)");
  await expect(page.locator(".hero-video")).toBeVisible();
  await expect.poll(() => page.locator(".hero-video").evaluate((video: HTMLVideoElement) => video.currentTime)).toBeGreaterThan(0);
  await expectNoOverflow(page);
  await page.screenshot({ path: testInfo.outputPath("inicio-escritorio.png"), animations: "disabled" });

  await page.getByRole("link", { name: "Ver productos destacados" }).click();
  await expect(header).toHaveClass(/site-header--solid/);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(header).not.toHaveClass(/site-header--solid/);
  await page.getByRole("link", { name: "Ver catálogo", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("4 productos");
  await page.getByRole("checkbox", { name: "Candado" }).check();
  await expect(page.getByRole("status")).toHaveText("1 producto");
  await page.getByRole("searchbox").fill("faro");
  await expect(page.getByRole("heading", { name: "No encontramos productos" })).toBeVisible();
  await page.getByRole("button", { name: "Ver todos los productos" }).click();
  await expect(page.getByRole("status")).toHaveText("4 productos");
  await page.getByRole("searchbox").fill("FÁRO");
  await expect(page.getByRole("status")).toHaveText("1 producto");

  const name = "Faro neblinero LED";
  const whatsapp = page.getByRole("link", { name: `Consultar ${name} por WhatsApp` });
  await expect(whatsapp).toHaveAttribute("href", /faro-neblinero/);
  const url = new URL((await whatsapp.getAttribute("href"))!);
  expect(url.origin).toBe("https://wa.me");
  expect(url.pathname).toBe("/51950051321");
  const message = url.searchParams.get("text");
  expect(message).toContain(name);
  expect(message).toMatch(/S\/\s*35[.,]00/);
  expect(message).toContain(new URL("/producto/faro-neblinero", process.env.SITE_URL || baseURL).href);

  await page.context().route("https://wa.me/**", (route) => route.fulfill({ body: "WhatsApp" }));
  const popup = page.waitForEvent("popup");
  await whatsapp.click();
  await (await popup).close();
  await expect(page).toHaveURL(/\/catalogo$/);
  await page.getByRole("link", { name: new RegExp(name) }).filter({ has: page.getByRole("heading", { name }) }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  await expect(page.getByRole("img", { name })).toBeVisible();
  await expect.poll(() => page.getByRole("img", { name }).evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /Faro%20neblinero\.jpg/);
  await expect(page.getByRole("link", { name: `Consultar ${name} por WhatsApp` })).toHaveAttribute("href", /faro-neblinero/);
  await expectNoOverflow(page);

  const direct = await page.goto("/producto/faro-neblinero");
  expect(direct?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  await expect(page.getByText("Cargando producto…", { exact: true })).toHaveCount(0);
});

test("menú móvil, ficha y formulario de contacto", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expectNoOverflow(page);
  await page.screenshot({ path: testInfo.outputPath("inicio-movil.png"), animations: "disabled" });
  const trigger = page.getByRole("button", { name: "Abrir menú" });
  await trigger.click();
  const menu = page.getByRole("dialog", { name: "Menú principal" });
  await expect(menu).toBeVisible();
  await expect.poll(async () => (await menu.boundingBox())?.x).toBe(0);
  expect((await menu.boundingBox())!.width).toBeLessThanOrEqual(195);
  await page.screenshot({ path: testInfo.outputPath("menu-movil.png"), animations: "disabled" });
  await page.mouse.click(350, 180);
  await expect(menu).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.keyboard.press("Escape");
  await expect(menu).not.toBeVisible();
  await trigger.click();
  const drawer = page.locator("#mobile-menu");
  await drawer.evaluate((element: HTMLDialogElement) => {
    element.addEventListener("transitionrun", (event) => {
      if (!element.open && event.propertyName === "transform") element.dataset.exitMotion = "true";
    });
  });
  await menu.getByRole("button", { name: "Cerrar menú" }).click();
  if (await page.evaluate(() => CSS.supports("overlay: auto") && CSS.supports("transition-behavior: allow-discrete"))) {
    await expect(drawer).toHaveAttribute("data-exit-motion", "true");
  }
  await expect(menu).not.toBeVisible();
  await trigger.click();
  await menu.getByRole("link", { name: "Catálogo" }).click();
  await expect(menu).not.toBeVisible();
  await page.getByRole("button", { name: "Mostrar filtros" }).click();
  await page.getByRole("checkbox", { name: "Candado" }).check();
  await page.getByRole("link", { name: /Candado para moto/, exact: false }).filter({ has: page.getByRole("heading", { name: "Candado para moto" }) }).click();
  await expect(page).toHaveURL(/\/producto\/Candado-para-moto$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Candado para moto");
  await expect(page.getByRole("heading", { name: "Especificaciones" })).toHaveCount(0);
  await expectNoOverflow(page);

  await page.route("https://www.google.com/maps**", (route) => route.fulfill({ body: "Mapa" }));
  await page.goto("/contacto");
  await expectNoOverflow(page);
  await page.evaluate(() => { window.open = () => null; });
  await page.getByLabel("Nombre completo").fill("Ana Pérez");
  await page.getByLabel("Celular (opcional)").fill("999 111 222");
  await page.getByLabel("¿En qué podemos ayudarte?").fill("Busco un repuesto para mi moto.");
  await page.getByRole("button", { name: "Abrir chat por WhatsApp" }).click();
  const href = await page.getByRole("link", { name: "Volver a abrir el chat" }).getAttribute("href");
  const message = new URL(href!).searchParams.get("text");
  expect(message).toContain("Ana Pérez");
  expect(message).toContain("999 111 222");
  expect(message).toContain("Busco un repuesto para mi moto.");

  const missing = await page.goto("/producto/no-existe");
  expect(missing?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Página no encontrada" })).toBeVisible();
});
