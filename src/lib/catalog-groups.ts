import type { Product } from "@/data/products";

export const catalogGroups = [
  { id: "cobertores", label: "Cobertores", match: /\b(?:cobertor(?:es)?|fundas?)\b/ },
  { id: "iluminacion", label: "Iluminación", match: /\b(?:iluminacion|luz|luces|faros?|neblineros?|exploradoras?|intermitentes?|direccionales?|focos?|cintas?\s+neon)\b/ },
  { id: "accesorios", label: "Accesorios", match: /\b(?:accesorios?|portacelular(?:es)?|soportes?|candados?)\b/ },
] as const;

type CatalogGroupId = (typeof catalogGroups)[number]["id"];

export function catalogGroup(id: unknown) {
  return catalogGroups.find((group) => group.id === id);
}

export function catalogGroupPath(id: CatalogGroupId) {
  return `/catalogo?grupo=${id}`;
}

export function groupForProduct({ category, name }: Pick<Product, "category" | "name">) {
  const match = (text: string) => {
    const normalized = text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
    return catalogGroups.find((group) => group.match.test(normalized))?.id;
  };
  // Legacy categories such as Repuestos also contain products outside these families.
  return match(category) ?? match(name);
}
