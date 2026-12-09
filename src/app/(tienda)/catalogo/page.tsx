import type { Metadata } from "next";
import { Suspense } from "react";
import { Catalog } from "@/components/catalog";
import { RevealSection } from "@/components/reveal-section";
import { catalogGroup, groupForProduct } from "@/lib/catalog-groups";
import { listPublishedProducts } from "@/lib/catalog-repository";
import { siteUrl } from "@/lib/site-url";
import { storeBrand } from "@/lib/store";

export const metadata: Metadata = {
  title: "Catálogo",
  description: `Encuentra repuestos y accesorios para moto en el catálogo de ${storeBrand.name}.`,
};

async function CatalogResults({ searchParams }: Pick<PageProps<"/catalogo">, "searchParams">) {
  const [products, params] = await Promise.all([listPublishedProducts(), searchParams]);
  const group = catalogGroup(params.grupo);
  const visible = group ? products.filter((product) => groupForProduct(product) === group.id) : products;
  return <Catalog key={group?.id ?? "all"} products={visible} origin={siteUrl} groupLabel={group?.label} />;
}

export default function CatalogPage({ searchParams }: PageProps<"/catalogo">) {
  return (
    <RevealSection className="shell inner-page" aria-labelledby="catalog-title" animateVisible streamedItems>
      <header className="section-heading page-heading" data-reveal-heading>
        <h1 id="catalog-title" className="display">Catálogo <span className="accent">completo</span></h1>
        <p>Repuestos y accesorios para tu moto.</p>
      </header>
      <Suspense fallback={<p className="catalog-loading" role="status">Cargando productos…</p>}>
        <CatalogResults searchParams={searchParams} />
      </Suspense>
    </RevealSection>
  );
}
