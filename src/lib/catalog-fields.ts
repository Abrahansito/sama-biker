import type { CatalogInsert, ProductInternalRow } from "./supabase/database";

export const maxProductPhotos = 8;
export const maxPhotoBytes = 3 * 1024 * 1024;
export const photoTypes = ["image/jpeg", "image/png", "image/webp"];
export const maxProductCodeLength = 64;
export const maxProductDescriptionLength = 2000;
export const lowStockRange = { min: 1, max: 3 } as const;

export function field(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export function priceInCents(value: string) {
  if (!/^\d{1,6}(?:[.,]\d{1,2})?$/.test(value)) return null;
  const [soles, cents = ""] = value.replace(",", ".").split(".");
  return Number(soles) * 100 + Number(cents.padEnd(2, "0"));
}

export function normalizeProductSearch(value: string) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

export function stockLabel(stock: number | null) {
  if (stock === null) return "Por confirmar";
  if (stock === 0) return "Agotado";
  return `${stock} ${stock === 1 ? "unidad" : "unidades"}`;
}

export function isLowStock(stock: number | null) {
  return stock !== null && stock >= lowStockRange.min && stock <= lowStockRange.max;
}

function productOptions(value: string) {
  const options = value.split(/[,\r\n]+/).map((option) => option.trim()).filter(Boolean);
  if (options.length > 12 || options.some((option) => option.length > 40)) return null;
  const names = new Set<string>();
  return options.filter((option) => {
    const name = option.toLocaleLowerCase("es");
    if (names.has(name)) return false;
    names.add(name);
    return true;
  });
}

type ProductFields = Omit<CatalogInsert, "id" | "images">;
type InternalProductFields = Omit<ProductInternalRow, "product_id">;

export function readProductFields(form: FormData): { values: ProductFields; internal: InternalProductFields } | { error: string } {
  const code = field(form, "code");
  const name = field(form, "name");
  const category = field(form, "category");
  const description = field(form, "description");
  const badge = field(form, "badge") || null;
  const features = field(form, "features").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const price = priceInCents(field(form, "price"));
  const purchasePrice = field(form, "purchasePrice");
  const purchase = priceInCents(purchasePrice);
  const regularPrice = field(form, "regularPrice");
  const regular = priceInCents(regularPrice);
  const stock = field(form, "stock");
  const sizes = productOptions(field(form, "sizes"));
  const colors = productOptions(field(form, "colors"));

  if (!name || name.length > 120 || !category || category.length > 60) {
    return { error: "Revisa el nombre y la categoría." };
  }
  if (description.length > maxProductDescriptionLength) return { error: `Usa hasta ${maxProductDescriptionLength} caracteres en la descripción.` };
  if (code.length > maxProductCodeLength) return { error: `Usa un código de hasta ${maxProductCodeLength} caracteres.` };
  if (price === null) return { error: "Escribe un precio de venta válido en soles, con hasta dos decimales." };
  if (purchasePrice && purchase === null) return { error: "Escribe un precio de compra válido en soles, con hasta dos decimales." };
  if (regularPrice && (regular === null || regular <= price)) {
    return { error: "El precio anterior debe ser válido y mayor que el precio de venta." };
  }
  if (stock && !/^\d{1,5}$/.test(stock)) return { error: "El stock debe ser un número entero entre 0 y 99999." };
  if (badge !== null && badge !== "NUEVO" && badge !== "OFERTA") return { error: "Selecciona una etiqueta válida." };
  if (features.length > 12 || features.some((line) => line.length > 160)) {
    return { error: "Usa hasta 12 especificaciones de 160 caracteres como máximo por línea." };
  }
  if (!sizes || !colors) return { error: "Usa hasta 12 tallas o colores por campo, de 40 caracteres como máximo cada uno." };

  return {
    internal: { code: code || null, purchase_price_cents: purchase },
    values: {
      name, category, description, badge, features, sizes, colors,
      price_cents: price,
      regular_price_cents: regular,
      stock_quantity: stock ? Number(stock) : null,
      published: form.get("published") === "on",
      featured: form.get("featured") === "on",
    },
  };
}
