"use client";

import { useId, useState, useSyncExternalStore } from "react";
import type { Product } from "@/data/products";
import { productMessage, whatsappLink, type ProductSelection } from "@/lib/store";
import { WhatsAppIcon } from "./whatsapp-icon";

const subscribe = () => () => {};

export function ProductWhatsApp({ product, origin, compact = false, selection }: {
  product: Pick<Product, "id" | "name" | "price" | "stock">;
  origin?: string;
  compact?: boolean;
  selection?: ProductSelection;
}) {
  const browserOrigin = useSyncExternalStore(subscribe, () => window.location.origin, () => "");
  return (
    <a className={compact ? "icon-button whatsapp-card-button" : "button button--whatsapp"}
      aria-label={`Consultar ${product.name} por WhatsApp`}
      href={whatsappLink(productMessage(product, origin || browserOrigin, selection))} target="_blank" rel="noopener noreferrer">
      <WhatsAppIcon />
      {!compact && (product.stock === 0 ? "Consultar reposición" : "Consultar")}
    </a>
  );
}

export function ProductInquiry({ product, origin }: { product: Product; origin?: string }) {
  const labelId = useId();
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const options = [
    { name: "size", label: "Talla", values: product.sizes, value: size, select: setSize },
    { name: "color", label: "Color", values: product.colors, value: color, select: setColor },
  ].filter(({ values }) => values?.length);

  return (
    <div className="detail-inquiry">
      {options.length > 0 && <div className="detail-options">
        {options.map(({ name, label, values, value, select }) => (
          <label key={name}>
            <span id={`${labelId}-${name}`}>{label}</span>
            <select aria-labelledby={`${labelId}-${name}`} value={value} onChange={(event) => select(event.currentTarget.value)}>
              <option value="">Sin elegir</option>
              {values?.map((option) => <option key={option}>{option}</option>)}
            </select>
          </label>
        ))}
      </div>}
      <ProductWhatsApp product={product} origin={origin} selection={{ size, color }} />
    </div>
  );
}
