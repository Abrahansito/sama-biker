export const salesHref = "/admin?ventas=1";
export const salesPageSize = 25;
export const saleSearchMaxLength = 120;
export const saleVoidReasonMaxLength = 300;

export function newSaleHref(productId?: string) {
  return `${salesHref}&nuevo=1${productId ? `&producto=${encodeURIComponent(productId)}` : ""}`;
}

type SaleFilters = { from: string; to: string; query: string };

function isDate(value: string) {
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value) || value.startsWith("0000-")) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function readSaleFilters({ desde, hasta, buscar }: Record<string, string | string[] | undefined>) {
  const filters: SaleFilters = {
    from: typeof desde === "string" ? desde : "",
    to: typeof hasta === "string" ? hasta : "",
    query: typeof buscar === "string" ? buscar.trim().slice(0, saleSearchMaxLength) : "",
  };
  const { from, to } = filters;
  const error = (from && !isDate(from)) || (to && !isDate(to)) ? "Selecciona fechas válidas."
    : from && to && from > to ? "La fecha inicial no puede ser posterior a la final." : null;
  return { filters, error };
}

export function salesPageHref({ from, to, query }: SaleFilters, page: number) {
  const params = new URLSearchParams({ ventas: "1" });
  if (from) params.set("desde", from);
  if (to) params.set("hasta", to);
  if (query) params.set("buscar", query);
  if (page > 1) params.set("pagina", String(page));
  return `/admin?${params}`;
}
