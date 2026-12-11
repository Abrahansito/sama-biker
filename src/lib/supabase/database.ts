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

export type ProductInternalRow = {
  product_id: string;
  code: string | null;
  purchase_price_cents: number | null;
};

export type CatalogSaleRow = {
  request_id: string;
  created_at: string;
  recorded_by: string;
  product_id: string;
  product_code: string | null;
  product_name: string;
  quantity: number;
  unit_price_cents: number;
  total_cents: number;
  status: "confirmed" | "voided";
  voided_at: string | null;
  voided_by: string | null;
  void_reason: string | null;
};

export type CatalogSaleEntry = Pick<CatalogSaleRow,
  "request_id" | "created_at" | "product_code" | "product_name" | "quantity" | "unit_price_cents" | "total_cents" | "status"
  | "voided_at" | "void_reason"
>;

type CatalogSalesHistory = {
  sales: CatalogSaleEntry[];
  matching_count: number;
  confirmed_count: number;
  units_sold: number;
  total_cents: string;
};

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
      catalog_product_internal: {
        Row: ProductInternalRow;
        Insert: ProductInternalRow;
        Update: Partial<Omit<ProductInternalRow, "product_id">>;
        Relationships: [{
          foreignKeyName: "catalog_product_internal_product_id_fkey";
          columns: ["product_id"];
          isOneToOne: true;
          referencedRelation: "catalog_products";
          referencedColumns: ["id"];
        }];
      };
      catalog_sales: {
        Row: CatalogSaleRow;
        Insert: never;
        Update: never;
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: {
      is_catalog_admin: { Args: never; Returns: boolean };
      save_catalog_product: {
        Args: {
          p_id: string;
          p_is_new: boolean;
          p_product: Omit<CatalogInsert, "id">;
          p_code: string | null;
          p_purchase_price_cents: number | null;
          p_original_stock: number | null;
        };
        Returns: string;
      };
      record_catalog_sale: {
        Args: { p_request_id: string; p_product_id: string; p_quantity: number; p_unit_price_cents: number };
        Returns: string;
      };
      get_catalog_sales_history: {
        Args: { p_from: string | null; p_to: string | null; p_query: string; p_page: number; p_page_size: number };
        Returns: CatalogSalesHistory[];
      };
      void_catalog_sale: {
        Args: { p_request_id: string; p_reason: string };
        Returns: string;
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
