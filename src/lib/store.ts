import type { Product } from "@/data/products";

export const navigation = [
  { href: "/", label: "Inicio" },
  { href: "/catalogo", label: "Catálogo" },
  { href: "/contacto", label: "Contacto" },
] as const;

export const whatsappNumber = "51950051321";
export const whatsappDisplay = "+51 950 051 321";

export function whatsappLink(message: string) {
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export const generalQuoteUrl = whatsappLink("Hola, SAMA BIKERS. Quisiera cotizar un repuesto para mi moto.");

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
    "Hola, SAMA BIKERS. Me interesa este producto:",
    `Producto: ${product.name}`,
    `Referencia: ${product.id}`,
    `Precio publicado: ${formatPrice(product.price)}`,
    ...(selection?.size ? [`Talla: ${selection.size}`] : []),
    ...(selection?.color ? [`Color: ${selection.color}`] : []),
    ...(origin ? [new URL(productPath(product.id), origin).href] : []),
    product.stock === 0 ? "¿Cuándo volverá a estar disponible?" : "¿Está disponible?",
  ].join("\n");
}
