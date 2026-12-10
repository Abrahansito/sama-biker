import type { Product } from "@/data/products";

const brandName = "Sama Biker";
const brandWordmark = brandName.toUpperCase();

export const storeBrand = {
  name: brandName,
  wordmark: brandWordmark,
  words: brandWordmark.split(" "),
  logo: "/imagen/sama-biker.webp",
} as const;

export const navigation = [
  { href: "/", label: "Inicio" },
  { href: "/catalogo", label: "Catálogo" },
  { href: "/contacto", label: "Contacto" },
] as const;

export const whatsappNumber = "51950051321";
export const whatsappDisplay = "+51 950 051 321";

export const storeLocation = {
  label: "Salas, Lambayeque, Perú",
  mapsUrl: "https://maps.app.goo.gl/8HD3fH5qmUUsWT8BA",
  embedUrl: `https://www.google.com/maps?${new URLSearchParams({ q: "Salas 14231, Lambayeque, Perú", output: "embed" })}`,
} as const;

export const tiktokProfileUrl = "https://www.tiktok.com/@sama.biker";

export const socialLinks = [
  { label: "Facebook", href: "https://www.facebook.com/Victorhuaman23" },
  { label: "TikTok", href: tiktokProfileUrl },
] as const;

export function whatsappLink(message: string) {
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export const generalQuoteUrl = whatsappLink(`Hola, ${storeBrand.wordmark}. Quisiera cotizar un repuesto para mi moto.`);
export const contactQuoteUrl = whatsappLink(`Hola, ${storeBrand.wordmark}. Quisiera hacer una consulta.`);

export function productPath(id: string) {
  return `/producto/${encodeURIComponent(id)}`;
}

const money = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });

export function formatPrice(price: number) {
  return money.format(price);
}

export type ProductSelection = { size?: string; color?: string };

export function productMessage(product: Pick<Product, "id" | "name" | "price" | "stock">, origin: string, selection?: ProductSelection) {
  return [
    `Hola, ${storeBrand.wordmark}. Me interesa este producto:`,
    `Producto: ${product.name}`,
    `Referencia: ${product.id}`,
    `Precio publicado: ${formatPrice(product.price)}`,
    ...(selection?.size ? [`Talla: ${selection.size}`] : []),
    ...(selection?.color ? [`Color: ${selection.color}`] : []),
    ...(origin ? [new URL(productPath(product.id), origin).href] : []),
    product.stock === 0 ? "¿Cuándo volverá a estar disponible?" : "¿Está disponible?",
  ].join("\n");
}
