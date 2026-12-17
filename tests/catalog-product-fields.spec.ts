import { expect, test } from "@playwright/test";
import { isLowStock, readProductFields, stockLabel } from "../src/lib/catalog-fields";
import { groupForProduct } from "../src/lib/catalog-groups";
import { productMessage } from "../src/lib/store";

function draft(overrides: Record<string, string> = {}) {
  const form = new FormData();
  for (const [key, value] of Object.entries({
    name: "Cobertor para moto", category: "Cobertores", description: "Incluye bolsa de almacenamiento.", price: "55,00", ...overrides,
  })) form.set(key, value);
  return form;
}

test("distingue stock desconocido de cero y guarda precios y variantes", () => {
  expect(readProductFields(draft())).toMatchObject({ values: {
    price_cents: 5500, stock_quantity: null, regular_price_cents: null, sizes: [], colors: [], published: false,
  } });
  expect(readProductFields(draft({ stock: "0", regularPrice: "65,50", sizes: "S, M, L, XL, xl", colors: "Rojo, Azul" }))).toMatchObject({
    values: { stock_quantity: 0, regular_price_cents: 6550, sizes: ["S", "M", "L", "XL"], colors: ["Rojo", "Azul"] },
  });
});

test("rechaza cantidades y ofertas inválidas antes de subir fotos", () => {
  for (const [field, value] of [["stock", "-1"], ["stock", "3.2"], ["stock", "100000"], ["regularPrice", "55"], ["regularPrice", "51"]]) {
    expect(readProductFields(draft({ [field]: value }))).toHaveProperty("error");
  }
  expect(readProductFields(draft({ sizes: "S".repeat(41) }))).toHaveProperty("error");
  expect(readProductFields(draft({ colors: Array.from({ length: 13 }, (_, i) => `Color ${i + 1}`).join(",") }))).toHaveProperty("error");
});

test("la descripción puede omitirse y conserva el límite de 2000 caracteres", () => {
  const withoutDescription = draft();
  withoutDescription.delete("description");
  expect(readProductFields(withoutDescription)).toHaveProperty("values.description", "");
  expect(readProductFields(draft({ description: "  " }))).toHaveProperty("values.description", "");
  const maxDescription = "A".repeat(2000);
  expect(readProductFields(draft({ description: maxDescription }))).toHaveProperty("values.description", maxDescription);
  expect(readProductFields(draft({ description: `${maxDescription}A` }))).toHaveProperty("error", "Usa hasta 2000 caracteres en la descripción.");
});

test("conserva los ceros del código y valida el costo sin mezclarlo con la ficha pública", () => {
  expect(readProductFields(draft())).toHaveProperty("internal", { code: null, purchase_price_cents: null });
  const result = readProductFields(draft({ code: "  0007-SB  ", purchasePrice: "24,95" }));
  expect(result).toHaveProperty("internal", { code: "0007-SB", purchase_price_cents: 2495 });
  expect(result).not.toHaveProperty("values.purchase_price_cents");
  expect(readProductFields(draft({ purchasePrice: "0" }))).toHaveProperty("internal.purchase_price_cents", 0);
  for (const purchasePrice of ["-1", "2.999", "1000000", "gratis"]) {
    expect(readProductFields(draft({ purchasePrice }))).toHaveProperty("error");
  }
  expect(readProductFields(draft({ code: "X".repeat(65) }))).toHaveProperty("error");
});

test("stock bajo incluye de 1 a 3 y no mezcla agotados o cantidades por confirmar", () => {
  expect([null, 0, 1, 2, 3, 4].filter(isLowStock)).toEqual([1, 2, 3]);
  expect(stockLabel(null)).toBe("Por confirmar");
  expect(stockLabel(0)).toBe("Agotado");
  expect(stockLabel(21)).toBe("21 unidades");
});

test("la consulta incluye las opciones y pregunta por reposición si no hay stock", () => {
  const product = { id: "cinta-neon", name: "Cinta neón", category: "Iluminación", price: 10, stock: 0 };
  expect(groupForProduct({ category: "Repuestos", name: product.name })).toBe("iluminacion");
  const message = productMessage(product, "https://example.test", { color: "Azul", size: "XL" });
  expect(message).toContain("Color: Azul");
  expect(message).toContain("Talla: XL");
  expect(message).toContain("https://example.test/producto/cinta-neon");
  expect(message).toContain("¿Cuándo volverá a estar disponible?");
});
