"use client";

import { useSyncExternalStore } from "react";
import type { Product } from "@/data/products";
import { productMessage, whatsappLink } from "@/lib/store";
import { WhatsAppIcon } from "./whatsapp-icon";

const subscribe = () => () => {};

export function ProductWhatsApp({ product, origin, compact = false }: {
  product: Pick<Product, "id" | "name" | "price">;
  origin?: string;
  compact?: boolean;
}) {
  const browserOrigin = useSyncExternalStore(subscribe, () => window.location.origin, () => "");
  return (
    <a className={compact ? "icon-button whatsapp-card-button" : "button button--whatsapp"}
      aria-label={`Consultar ${product.name} por WhatsApp`}
      href={whatsappLink(productMessage(product, origin || browserOrigin))} target="_blank" rel="noopener noreferrer">
      <WhatsAppIcon />
      {!compact && "Consultar"}
    </a>
  );
}
