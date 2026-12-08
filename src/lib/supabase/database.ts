import type { Product } from "@/data/products";

export type CatalogRow = {
  id: string;
  name: string;
  category: string;
  price_cents: number;
  regular_price_cents: number | null;
  stock_quantity: number | null;
  sizes: string[];
  colors: string[];
  badge: NonNullable<Product["badge"]> | null;
  description: string;
  features: string[];
  images: string[];
  published: boolean;
  featured: boolean;
  sort_order: number;
  created_at: string;
};

export type CatalogInsert = Omit<CatalogRow, "created_at" | "sort_order">;

export type Database = {
  public: {
    Tables: {
      catalog_categories: {
        Row: { name: string };
        Insert: { name: string };
        Update: { name?: string };
        Relationships: [];
      };
      catalog_products: {
        Row: CatalogRow;
        Insert: CatalogInsert;
        Update: Partial<Omit<CatalogInsert, "id">>;
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: { is_catalog_admin: { Args: never; Returns: boolean } };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
