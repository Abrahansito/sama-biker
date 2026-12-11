import { expect, test } from "@playwright/test";
import { newSaleHref, readSaleFilters, salesPageHref } from "../src/lib/admin-sales";

test("el historial valida fechas reales y conserva los filtros en la paginación", () => {
  const { filters, error } = readSaleFilters({ desde: "2026-12-10", hasta: "2026-12-10", buscar: " 0007-SB " });
  expect(error).toBeNull();
  expect(salesPageHref(filters, 2)).toBe("/admin?ventas=1&desde=2026-12-10&hasta=2026-12-10&buscar=0007-SB&pagina=2");
  expect(readSaleFilters({ desde: "2026-02-30" }).error).toBeTruthy();
  expect(readSaleFilters({ desde: "2026-12-11", hasta: "2026-12-10" }).error).toBeTruthy();
  expect(readSaleFilters({ hasta: "2028-02-29" }).error).toBeNull();
  expect(newSaleHref("portacelular-moto")).toBe("/admin?ventas=1&nuevo=1&producto=portacelular-moto");
});
