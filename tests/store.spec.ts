import { expect, test, type Page } from "@playwright/test";

async function expectNoOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
}

test("la pestaña muestra la marca samabiker y un solo favicon", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("samabiker");
  const brand = page.getByRole("link", { name: "Sama Biker, inicio", exact: true });
  await expect(brand.getByRole("img", { name: "Sama Biker", exact: true })).toHaveAttribute("src", /sama-biker\.webp/);
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "SAMA BIKER", exact: true })).toBeVisible();
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /Sama Biker en Salas/);
  const icon = page.locator('head link[rel="icon"]');
  await expect(icon).toHaveCount(1);
  await expect(icon).toHaveAttribute("href", /^\/favicon\.ico(?:\?|$)/);
  const iconUrl = (await icon.getAttribute("href"))!;
  const response = await page.request.get(iconUrl);
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-type"]).toMatch(/^image\//);
  const size = await page.evaluate(async (url) => {
    const image = new Image();
    image.src = url;
    await image.decode();
    return [image.naturalWidth, image.naturalHeight];
  }, iconUrl);
  expect(size[0]).toBeGreaterThanOrEqual(16);
  expect(size[0]).toBe(size[1]);

  await page.goto("/catalogo");
  await expect(page).toHaveTitle("Catálogo | samabiker");
  await expect(icon).toHaveCount(1);
});

test("el panel tiene estilo propio y protege la edición sin una sesión de administrador", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin?nuevo=1");
  const title = page.getByRole("heading", { name: "Administración", exact: true });
  const signIn = page.getByRole("region", { name: "Administración" });
  const email = signIn.getByLabel("Correo", { exact: true });
  const configuration = signIn.getByText(/Supabase aún no está conectado\.|Falta configurar la clave de sesión del panel\./);
  const returnLink = page.getByRole("link", { name: "Volver a la tienda" });

  await expect(title).toBeVisible();
  await expect(page.getByRole("link", { name: "SAMA BIKER", exact: true })).toBeVisible();
  await expect(title).toHaveCSS("font-style", "italic");
  await expect(page.getByRole("main")).toHaveCSS("color-scheme", "dark");
  await expect(page.locator(".site-header, .site-footer")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Guardar producto" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Productos", exact: true })).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  expect((await signIn.boundingBox())!.x).toBeGreaterThan(720);
  expect((await page.request.get("/imagen/admin-taller.webp")).ok()).toBe(true);
  await expect(email.or(configuration)).toBeVisible();

  for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    if (await email.isVisible()) {
      await expect(email).toHaveAttribute("autocomplete", "username");
      await expect(signIn.getByLabel("Contraseña", { exact: true })).toHaveAttribute("type", "password");
      await expect(signIn.getByRole("button", { name: "Iniciar sesión" })).toBeInViewport({ ratio: 1 });
    }
    await expect(returnLink).toBeInViewport({ ratio: 1 });
    await expectNoOverflow(page);
  }
  await page.screenshot({ path: testInfo.outputPath("admin-acceso-movil.png") });

  await page.goto("/admin?categorias=1");
  await expect(email.or(configuration)).toBeVisible();
  await expect(page.locator("[data-admin-shell]")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Crear categoría" })).toHaveCount(0);

  await returnLink.click();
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
      const links = page.locator('a[href^="https://wa.me/"]:visible');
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

test("Contacto y el pie de página enlazan a Salas y a las redes de Sama Biker", async ({ page }, testInfo) => {
  await page.route("https://www.google.com/maps**", (route) => route.fulfill({ body: "Mapa de Salas" }));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/contacto");

  const map = page.getByTitle("Mapa de Salas, Lambayeque, Perú");
  const embed = new URL((await map.getAttribute("src"))!);
  expect(embed.origin).toBe("https://www.google.com");
  expect(embed.searchParams.get("q")).toBe("Salas 14231, Lambayeque, Perú");
  expect(embed.searchParams.get("output")).toBe("embed");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /Salas, Lambayeque/);
  await expect(page.getByText(/Chiclayo/)).toHaveCount(0);

  const information = page.getByRole("region", { name: "Información", exact: true });
  const methods = information.locator(".contact-method");
  await expect(methods).toHaveText([/Ubicación/, /Chat de atención/, "Facebook", "TikTok"]);
  await expect(information.getByRole("heading", { name: "Redes sociales" })).toHaveCount(0);

  for (const width of [1440, 540, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const iconBoxes = await methods.locator(".service-icon").evaluateAll((icons) => icons.map((icon) => {
      const { x, width, height } = icon.getBoundingClientRect();
      return { x, width, height, textX: icon.nextElementSibling!.getBoundingClientRect().x };
    }));
    expect(iconBoxes).toHaveLength(4);
    expect(iconBoxes).toEqual(Array(4).fill(iconBoxes[0]));
    for (const area of [page.getByRole("main"), page.getByRole("contentinfo")]) {
      const directions = area.getByRole("link", { name: "Salas, Lambayeque, Perú en Google Maps" });
      await expect(directions).toBeVisible();
      await expect(directions).toHaveAttribute("href", "https://maps.app.goo.gl/8HD3fH5qmUUsWT8BA");
      await expect(directions.locator("svg")).toHaveCount(1);
      for (const [name, href, icon] of [["Facebook", "https://www.facebook.com/Victorhuaman23", "facebook"], ["TikTok", "https://www.tiktok.com/@sama.biker", "tiktok"]]) {
        const link = area.getByRole("link", { name, exact: true });
        await expect(link).toBeVisible();
        await expect(link).toHaveAttribute("href", href);
        await expect(link).toHaveAttribute("target", "_blank");
        await expect(link.locator("svg")).toHaveCount(1);
        await expect(link.locator(`svg[data-icon="${icon}"]`)).toBeVisible();
      }
    }
    await expectNoOverflow(page);
    if (width !== 540) await page.screenshot({ path: testInfo.outputPath(`contacto-redes-${width}.png`), fullPage: true });
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const link of await information.getByRole("link").all()) {
    const icon = link.locator(".service-icon");
    await icon.hover();
    await expect(icon).toHaveCSS("border-top-color", "rgb(250, 68, 73)");
    await expect(link).toHaveCSS("text-decoration-line", "none");
  }
  await page.mouse.move(0, 0);
  await information.getByRole("link", { name: "Facebook", exact: true }).focus();
  await page.keyboard.press("Tab");
  const tiktok = information.getByRole("link", { name: "TikTok", exact: true });
  await expect(tiktok).toBeFocused();
  await expect(tiktok.locator(".service-icon")).toHaveCSS("border-top-color", "rgb(250, 68, 73)");
  await expect(tiktok).toHaveCSS("outline-style", "solid");
  await expect(tiktok).toHaveCSS("text-decoration-line", "none");

  await page.goto("/");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /Salas, Lambayeque/);
  await expect(page.getByRole("contentinfo").getByRole("navigation", { name: "Redes sociales" })).toBeVisible();
  const catalogLink = page.getByRole("link", { name: "Ver catálogo completo", exact: true });
  await catalogLink.hover();
  await expect(catalogLink).toHaveCSS("text-decoration-line", "none");
});

test("la portada carga el encuadre móvil y muestra la moto antes del título", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    const steps: string[] = [];
    document.addEventListener("animationstart", ({ target }) => {
      if (!(target instanceof Element) || !target.closest('[data-entrance="playing"]')) return;
      const step = target.matches("[data-hero-bike]") ? "moto" : target.closest("#hero-title") && target.textContent?.trim();
      if (step) {
        steps.push(step);
        document.documentElement.dataset.heroSteps = steps.join(",");
      }
    });
  });
  await page.goto("/");
  const hero = page.locator('section[aria-labelledby="hero-title"]');
  const photo = page.locator("picture img");
  await expect.poll(() => photo.evaluate((image: HTMLImageElement) => image.currentSrc)).toMatch(/portada-sama-movil\.webp$/);
  await expect.poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await expectNoOverflow(page);

  await expect(page.locator("html")).toHaveAttribute("data-hero-steps", "moto,SAMA,BIKER");
  await expect(hero.getByRole("button", { name: "Repetir entrada" })).toHaveCount(0);
  const jump = hero.getByRole("link", { name: "Ver productos destacados" });
  await expect(jump).toBeVisible();
  await expect(jump).toHaveText("");
  await expect(jump.locator("svg")).toBeVisible();
  const arrowOffset = await jump.evaluate((element) => {
    const box = element.getBoundingClientRect();
    return Math.abs(box.left + box.width / 2 - document.documentElement.clientWidth / 2);
  });
  expect(arrowOffset).toBeLessThanOrEqual(1);
});

test("la moto se reduce sin recortes al cambiar el tamaño de la ventana", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const hero = page.locator('section[aria-labelledby="hero-title"]');
  const photo = hero.locator("picture img");
  let mobileWidth = 0;

  for (const [width, height, mobile] of [
    [1440, 900, false], [1821, 650, false], [768, 620, false], [724, 516, false], [667, 375, false],
    [568, 320, false], [544, 450, false], [390, 844, true], [320, 568, true],
  ] as const) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => photo.evaluate((image: HTMLImageElement) => image.currentSrc))
      .toMatch(mobile ? /portada-sama-movil\.webp$/ : /portada-sama\.webp$/);
    const aspect = await photo.evaluate(async (image: HTMLImageElement) => {
      await image.decode();
      return image.naturalWidth / image.naturalHeight;
    });
    const box = (await photo.boundingBox())!;
    expect(box.width / box.height).toBeCloseTo(aspect, 2);
    await expect(photo).toHaveCSS("object-fit", "contain");
    await expect(photo, `foto en ${width} × ${height}`).toBeInViewport({ ratio: .999 });
    await expectNoOverflow(page);
    await expect(hero.getByRole("link", { name: "Ver catálogo", exact: true })).toBeInViewport({ ratio: 1 });
    await expect(hero.getByRole("link", { name: "Cotizar por WhatsApp", exact: true })).toBeInViewport({ ratio: 1 });
    await expect(hero.getByRole("link", { name: "Ver productos destacados" })).toBeInViewport({ ratio: 1 });
    if (width === 390) mobileWidth = box.width;
    if (width === 320) expect(box.width).toBeLessThan(mobileWidth);
  }
});

test("los faros acompañan la foto y brillan más al pasar el cursor por la moto", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const bike = page.locator("[data-hero-bike]");
  const lights = bike.locator("svg");
  await expect(lights).toHaveCSS("opacity", "0.55");
  await expect(lights.locator("path:visible")).toHaveCount(1);
  const bounds = (await bike.boundingBox())!;
  await bike.hover({ position: { x: bounds.width * .6, y: bounds.height * .43 } });
  await expect(lights).toHaveCSS("opacity", "1");
  expect(await bike.boundingBox()).toEqual(bounds);
  await page.mouse.move(0, 0);
  await expect(lights).toHaveCSS("opacity", "0.55");

  await page.setViewportSize({ width: 390, height: 844 });
  const photo = bike.locator("img");
  await expect.poll(() => photo.evaluate((image: HTMLImageElement) => image.currentSrc)).toMatch(/portada-sama-movil\.webp$/);
  await expect(lights.locator("path").last()).toBeVisible();
  await expect(lights.locator("path").first()).toBeHidden();
  await expect(lights).toHaveCSS("opacity", "0.55");
});

test("la misma frase acompaña al título en escritorio y móvil", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const hero = page.locator('section[aria-labelledby="hero-title"]');
  const title = hero.getByRole("heading", { name: "SAMA BIKER", exact: true });
  const word = title.locator(":scope > span").last();
  const copy = hero.getByText("Equipa tu moto y rueda con confianza en cada kilómetro.", { exact: true });
  const image = hero.locator("picture img");
  const catalog = hero.getByRole("link", { name: "Ver catálogo", exact: true });

  for (const [width, height] of [[1440, 900], [390, 658], [320, 568], [667, 375]]) {
    await page.setViewportSize({ width, height });
    await expect(copy).toHaveCount(1);
    await expect(copy).toBeVisible();
    await expect(word).toHaveCSS("filter", /drop-shadow/);
    await expect(copy).not.toHaveCSS("text-shadow", "none");
    await page.evaluate(() => document.fonts.ready);

    const headingBox = (await title.boundingBox())!;
    const copyBox = (await copy.boundingBox())!;
    expect(copyBox.y + copyBox.height).toBeLessThanOrEqual((await catalog.boundingBox())!.y);
    if (width <= 760 && height > width) {
      expect(copyBox.x).toBeGreaterThanOrEqual(headingBox.x + headingBox.width);
      expect(copyBox.y).toBeLessThan(headingBox.y + headingBox.height);
      expect(copyBox.y + copyBox.height).toBeLessThanOrEqual((await image.boundingBox())!.y);
    } else {
      expect(copyBox.x).toBe(headingBox.x);
      expect(copyBox.y).toBeGreaterThanOrEqual(headingBox.y + headingBox.height);
    }
    if (width === 1440) {
      const glow = await word.evaluate((element) => getComputedStyle(element).filter);
      const shadow = await copy.evaluate((element) => getComputedStyle(element).textShadow);
      await title.hover();
      await expect(word).not.toHaveCSS("filter", glow);
      expect(await title.boundingBox()).toEqual(headingBox);
      await copy.hover();
      await expect(copy).not.toHaveCSS("text-shadow", shadow);
      expect(await copy.boundingBox()).toEqual(copyBox);
    }
    await expectNoOverflow(page);
  }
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
  await expect(whatsapp).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(whatsapp).toHaveCSS("color", "rgb(250, 250, 250)");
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
    const logo = header.getByRole("link", { name: "Sama Biker, inicio", exact: true });
    const desktopNav = header.getByRole("navigation", { name: "Navegación principal" });
    const control = viewport.width > 760
      ? header.getByRole("link", { name: "Cotizar por WhatsApp", exact: true })
      : header.getByRole("button", { name: "Abrir menú" });
    const geometry = async () => {
      await page.evaluate(() => document.fonts.ready);
      return [await header.boundingBox(), await logo.boundingBox(), await control.boundingBox(),
        await control.evaluate((element) => getComputedStyle(element).transform)];
    };

    await page.goto("/");
    await expect(header).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(header).toHaveCSS("border-bottom-color", "rgba(0, 0, 0, 0)");
    await page.evaluate(() => window.scrollTo({ top: 180, behavior: "instant" }));
    await expect(header).toHaveCSS("background-color", "rgb(11, 11, 13)");
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect(header).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(header).toHaveCSS("height", viewport.width > 760 ? "77px" : "65px");
    if (viewport.width > 760) {
      await expect(desktopNav.getByRole("link")).toHaveText(["Inicio", "Catálogo", "Contacto"]);
      await expect(desktopNav.getByRole("link", { name: "Inicio" })).toHaveAttribute("aria-current", "page");
      await expect(control).toHaveText("Cotizar ahora");
      await expect(control.locator('svg[data-icon="whatsapp"]')).toBeVisible();
      const centerOffset = await desktopNav.evaluate((element) => {
        const box = element.getBoundingClientRect();
        return Math.abs(box.left + box.width / 2 - document.documentElement.clientWidth / 2);
      });
      expect(centerOffset).toBeLessThanOrEqual(1);
    }
    const home = await geometry();
    const displayFamily = await page.locator("#hero-title").evaluate((element) => getComputedStyle(element).fontFamily);

    for (const path of ["/catalogo", "/producto/faro-neblinero", "/contacto"]) {
      await page.goto(path);
      await expect(header).toHaveCSS("background-color", "rgb(11, 11, 13)");
      expect(await geometry()).toEqual(home);
      if (viewport.width > 760) {
        if (path.startsWith("/producto/")) {
          await expect(desktopNav.getByRole("link", { name: "Catálogo" })).toHaveClass("nav-link is-active");
        } else {
          await expect(desktopNav.locator(`[href="${path}"]`)).toHaveAttribute("aria-current", "page");
        }
      }
      const title = page.getByRole("heading", { level: 1 });
      expect((await title.boundingBox())!.y).toBeGreaterThan((await header.boundingBox())!.height);
      if (!path.startsWith("/producto/")) await expect(title).toHaveCSS("font-family", displayFamily);
    }
  }
});

test.describe("primera carga sin JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("el navbar es transparente sobre la portada desde el HTML inicial", async ({ page }) => {
    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(viewport);
      await page.goto("/");
      const header = page.getByRole("banner");
      await expect(header).toHaveClass("site-header");
      await expect(header).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      await expect(header).toHaveCSS("border-bottom-color", "rgba(0, 0, 0, 0)");
      const hero = page.locator('section[aria-labelledby="hero-title"]');
      await expect(hero.getByRole("link", { name: "Ver catálogo", exact: true })).toHaveCSS("border-radius", "10px");
      await expect(hero.getByRole("link", { name: "Cotizar por WhatsApp" })).toHaveCSS("border-radius", "10px");

      await page.goto("/catalogo");
      await expect(header).toHaveCSS("background-color", "rgb(11, 11, 13)");
    }
  });
});

test("inicio estable en primera visita y recarga sin caché", async ({ page }, testInfo) => {
  await page.route("**/*.woff2", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 700));
    await route.continue();
  });
  for (const visit of ["primera-visita", "recarga"]) {
    if (visit === "recarga") await page.reload();
    else await page.goto("/");

    const photo = page.locator("picture img");
    await expect(page.locator("video")).toHaveCount(0);
    await expect(page.locator('link[rel="preload"][as="font"]')).toHaveCount(2);
    await expect.poll(() => page.evaluate(() => {
      const fonts = ["#hero-title", "body"].map((selector) =>
        getComputedStyle(document.querySelector(selector)!).fontFamily.split(",")[0].replace(/["']/g, "").trim(),
      );
      return fonts.every((family) => Array.from(document.fonts).some((font) =>
        font.family.replace(/["']/g, "") === family && font.status === "loaded" && font.display === "block",
      ));
    })).toBe(true);
    await expect.poll(() => photo.evaluate(async (element: HTMLImageElement) => {
      await element.decode();
      return element.naturalWidth;
    })).toBeGreaterThan(0);
    await page.screenshot({ path: testInfo.outputPath(`${visit}.png`) });
  }

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.getByRole("button", { name: "Repetir entrada" })).toHaveCount(0);
  await expect(page.locator("picture img")).toBeVisible();
  await expect.poll(() => page.getByRole("heading", { level: 1 }).evaluate((element) =>
    element.getAnimations({ subtree: true }).length,
  )).toBe(0);
});

test("la portada sigue disponible si la foto no carga", async ({ page }) => {
  await page.route("**/imagen/portada-sama*.webp", (route) => route.abort());
  await page.goto("/");
  const hero = page.locator('section[aria-labelledby="hero-title"]');
  await expect(hero.locator("[data-hero-bike] svg")).toHaveCount(0);
  await expect(hero.getByRole("heading", { name: "SAMA BIKER", exact: true })).toBeVisible();
  await expect(hero.getByRole("link", { name: "Ver catálogo", exact: true })).toBeVisible();
  await expect(hero.getByRole("link", { name: "Ver productos destacados" })).toBeVisible();
});

test("inicio, catálogo y consulta de un producto", async ({ page, baseURL }, testInfo) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("SAMA BIKER");
  const header = page.getByRole("banner");
  await expect(header.getByRole("navigation", { name: "Navegación principal" })).toBeVisible();
  await expect(header).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(page.locator("picture img")).toBeVisible();
  const quote = page.getByRole("main").getByRole("link", { name: "Cotizar por WhatsApp", exact: true });
  const quoteUrl = new URL((await quote.getAttribute("href"))!);
  expect(quoteUrl.origin + quoteUrl.pathname).toBe("https://wa.me/51950051321");
  expect(quoteUrl.searchParams.get("text")).toContain("Hola, SAMA BIKER.");
  expect(quoteUrl.searchParams.get("text")).toContain("cotizar un repuesto");
  await expect(header.getByRole("link", { name: "Cotizar por WhatsApp", exact: true })).toHaveAttribute("href", quoteUrl.href);
  await expectNoOverflow(page);
  await page.screenshot({ path: testInfo.outputPath("inicio-escritorio.png"), animations: "disabled" });

  await page.getByRole("link", { name: "Ver productos destacados" }).click();
  await expect(page).toHaveURL(/#destacados$/);
  await expect(page.locator("#featured-title")).toBeInViewport({ ratio: 1 });
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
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
  expect(message).toContain("Hola, SAMA BIKER.");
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
  const productImage = page.getByRole("img", { name });
  await expect(productImage).toBeVisible();
  await expect.poll(() => productImage.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  const displayed = new URL(await productImage.evaluate((img: HTMLImageElement) => img.currentSrc));
  const original = displayed.pathname === "/_next/image" ? displayed.searchParams.get("url")! : displayed.href;
  const metaImage = page.locator('meta[property="og:image"]');
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", `${name} | SAMA BIKER`);
  await expect(metaImage).toHaveAttribute("content", /^https?:\/\//);
  const shared = new URL((await metaImage.getAttribute("content"))!);
  expect(shared.href).toBe(new URL(original, shared.origin).href);
  const detailQuote = page.getByRole("link", { name: `Consultar ${name} por WhatsApp` });
  await expect(detailQuote).toHaveAttribute("href", /faro-neblinero/);
  await expect(detailQuote).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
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
  const drawerQuote = menu.getByRole("link", { name: "Cotizar por WhatsApp", exact: true });
  await expect(drawerQuote).toHaveText("Cotizar ahora");
  await expect(drawerQuote).toHaveAttribute("href", /^https:\/\/wa\.me\/51950051321\?text=/);
  await expect(drawerQuote.locator('svg[data-icon="whatsapp"]')).toBeVisible();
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
  expect(message).toContain("Hola, SAMA BIKER. Soy Ana Pérez.");
  expect(message).toContain("Ana Pérez");
  expect(message).toContain("999 111 222");
  expect(message).toContain("Busco un repuesto para mi moto.");

  const missing = await page.goto("/producto/no-existe");
  expect(missing?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Página no encontrada" })).toBeVisible();
});
