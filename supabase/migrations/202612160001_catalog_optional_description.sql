begin;

alter table public.catalog_products
  drop constraint catalog_products_description_check,
  add constraint catalog_products_description_check check (char_length(btrim(description)) <= 2000);

commit;
