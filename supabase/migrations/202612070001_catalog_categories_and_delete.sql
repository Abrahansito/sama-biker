begin;

create table public.catalog_categories (
  name text primary key check (name = btrim(name) and char_length(name) between 1 and 60)
);

create unique index catalog_categories_name_unique
  on public.catalog_categories (lower(name));

alter table public.catalog_categories enable row level security;
revoke all on public.catalog_categories from public, anon, authenticated;
grant select, insert on public.catalog_categories to authenticated;

create policy "Catalog admins can read categories"
  on public.catalog_categories for select to authenticated
  using ((select public.is_catalog_admin()));

create policy "Catalog admins can create categories"
  on public.catalog_categories for insert to authenticated
  with check ((select public.is_catalog_admin()));

-- Keep the oldest spelling when existing products differ only by case or surrounding spaces.
insert into public.catalog_categories (name)
select distinct on (lower(btrim(category))) btrim(category)
from public.catalog_products
order by lower(btrim(category)), created_at, id;

update public.catalog_products as product
set category = category.name
from public.catalog_categories as category
where lower(btrim(product.category)) = lower(category.name)
  and product.category <> category.name;

alter table public.catalog_products
  add constraint catalog_products_category_fk
  foreign key (category) references public.catalog_categories (name) on update cascade on delete restrict;

grant delete on public.catalog_products to authenticated;

create policy "Catalog admins can delete products"
  on public.catalog_products for delete to authenticated
  using ((select public.is_catalog_admin()));

commit;
