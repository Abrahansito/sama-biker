"use client";

import { ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Product } from "@/data/products";
import { ProductCard } from "./product-card";

function normalized(value: string) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("es").trim();
}

export function Catalog({ products, origin, groupLabel }: { products: Product[]; origin?: string; groupLabel?: string }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const resultsContent = useRef<HTMLDivElement>(null);
  const categories = Array.from(new Set(products.map(({ category }) => category))).sort((a, b) => a.localeCompare(b, "es"));
  const search = normalized(query);
  const results = products.filter(({ name, category }) =>
    normalized(name).includes(search) && (!selected.length || selected.includes(category)),
  );
  const resultIds = results.map(({ id }) => id).join("\n");
  const previousResultIds = useRef(resultIds);

  useEffect(() => {
    if (previousResultIds.current === resultIds) return;
    previousResultIds.current = resultIds;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const animation = resultsContent.current?.animate(
      [{ opacity: 0.82, transform: "translateY(4px)" }, { opacity: 1, transform: "translateY(0)" }],
      { duration: 180, easing: "ease-out" },
    );
    return () => animation?.cancel();
  }, [resultIds]);

  function reset() {
    setQuery("");
    setSelected([]);
  }

  return (
    <div className="catalog-layout">
      <aside className="catalog-aside" aria-label="Filtros de catálogo">
        <button type="button" className="button button--outline filter-toggle" aria-controls="filters"
          aria-expanded={filtersOpen} onClick={() => setFiltersOpen(!filtersOpen)}>
          <SlidersHorizontal size={18} aria-hidden="true" /> {filtersOpen ? "Ocultar filtros" : "Mostrar filtros"}
          <ChevronDown className="filter-chevron" size={16} aria-hidden="true" />
        </button>
        <div className="filters" id="filters" data-open={filtersOpen}>
          <label className="field-label" htmlFor="search">Buscar producto</label>
          <div className="search-field">
            <Search size={18} aria-hidden="true" />
            <input type="search" id="search" value={query} placeholder="Ej. Faro, candado…" onChange={(event) => setQuery(event.target.value)} />
          </div>
          <fieldset className="categories">
            <legend className="field-label">Categorías</legend>
            {categories.map((category) => (
              <label className="filter-option" key={category}>
                <input type="checkbox" checked={selected.includes(category)} onChange={(event) => {
                  const checked = event.target.checked;
                  setSelected((current) => checked ? [...current, category] : current.filter((value) => value !== category));
                }} />
                {category}
              </label>
            ))}
          </fieldset>
          {(selected.length > 0 || query) && <button type="button" className="text-button" onClick={reset}>Limpiar filtros</button>}
        </div>
      </aside>

      <section className="catalog-results" aria-label="Productos">
        {groupLabel && (
          <Link className="catalog-group" href="/catalogo" aria-label={`Quitar filtro de ${groupLabel}`} title="Quitar filtro">
            {groupLabel} <X size={16} aria-hidden="true" />
          </Link>
        )}
        <p className="result-count" role="status">{results.length} {results.length === 1 ? "producto" : "productos"}</p>
        <div className="catalog-results-content" ref={resultsContent}>
          {results.length ? (
            <div className="product-grid catalog-grid">
              {results.map((product) => <ProductCard key={product.id} product={product} origin={origin} />)}
            </div>
          ) : (
            <div className="empty-state">
              <Search size={30} aria-hidden="true" />
              <h2>No encontramos productos</h2>
              {groupLabel ? (
                <Link href="/catalogo" className="button button--outline">Ver todos los productos</Link>
              ) : (
                <button type="button" className="button button--outline" onClick={reset}>Ver todos los productos</button>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
