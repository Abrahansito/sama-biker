import type { Metadata } from "next";
import { Catalog } from "@/components/catalog";
import { products } from "@/data/products";
import { siteUrl } from "@/lib/site-url";

export const metadata: Metadata = {
  title: "Catálogo",
  description: "Encuentra repuestos y accesorios para moto en el catálogo de Sama Bikers.",
};

export default function CatalogPage() {
  return (
    <div className="shell inner-page">
      <header className="section-heading page-heading">
        <h1 className="display">Catálogo <span className="accent">completo</span></h1>
        <p>Repuestos y accesorios para tu moto.</p>
      </header>
      <Catalog products={products} origin={siteUrl} />
    </div>
  );
}
