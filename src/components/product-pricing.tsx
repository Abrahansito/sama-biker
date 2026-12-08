import { CircleCheck, Clock3, PackageX } from "lucide-react";
import type { Product } from "@/data/products";
import { formatPrice } from "@/lib/store";

export function ProductPrice({ product }: { product: Product }) {
  const { price, regularPrice, badge } = product;
  const previous = regularPrice !== undefined && regularPrice > price ? regularPrice : null;
  const discount = previous === null ? 0 : Math.floor((Math.round(previous * 100) - Math.round(price * 100)) * 100 / Math.round(previous * 100));

  return (
    <div className="product-pricing">
      {previous !== null && <s aria-label={`Precio anterior: ${formatPrice(previous)}`}>{formatPrice(previous)}</s>}
      <div>
        <strong>{formatPrice(price)}</strong>
        {(previous !== null || badge === "OFERTA") && (
          <span className="product-offer">{discount > 0 ? `−${discount}%` : "Oferta"}</span>
        )}
      </div>
    </div>
  );
}

export function ProductAvailability({ stock, compact = false }: { stock?: number; compact?: boolean }) {
  const status = stock === undefined
    ? { text: compact ? "Por confirmar" : "Consultar disponibilidad", icon: Clock3, tone: "unknown" }
    : stock === 0
      ? { text: "Agotado", icon: PackageX, tone: "out" }
      : stock <= 5
        ? { text: stock === 1 ? "Última unidad" : `Últimas ${stock}${compact ? "" : " unidades"}`, icon: Clock3, tone: "low" }
        : { text: "En stock", icon: CircleCheck, tone: "available" };
  const Icon = status.icon;
  return <p className="product-availability" data-stock={status.tone}><Icon size={15} aria-hidden="true" />{status.text}</p>;
}
