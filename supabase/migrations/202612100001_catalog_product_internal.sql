begin;

create table public.catalog_product_internal (
  product_id text primary key references public.catalog_products (id) on delete cascade,
  code text check (code = btrim(code) and char_length(code) between 1 and 64),
  purchase_price_cents integer check (purchase_price_cents between 0 and 99999999)
);

create unique index catalog_product_internal_code_unique
  on public.catalog_product_internal (lower(code)) where code is not null;

alter table public.catalog_product_internal enable row level security;
revoke all on public.catalog_product_internal from public, anon, authenticated;
grant select, insert, update on public.catalog_product_internal to authenticated;

create policy "Catalog admins can manage internal product data"
  on public.catalog_product_internal for all to authenticated
  using ((select public.is_catalog_admin()))
  with check ((select public.is_catalog_admin()));

create function public.save_catalog_product(
  p_id text,
  p_is_new boolean,
  p_product jsonb,
  p_code text,
  p_purchase_price_cents integer,
  p_original_stock integer
)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  draft public.catalog_products%rowtype;
begin
  if not public.is_catalog_admin() then
    raise exception using errcode = '42501', message = 'catalog_admin_required';
  end if;

  draft := pg_catalog.jsonb_populate_record(null::public.catalog_products, p_product);

  if p_is_new then
    insert into public.catalog_products (
      id, name, category, description, badge, features, images, sizes, colors,
      price_cents, regular_price_cents, stock_quantity, published, featured
    ) values (
      p_id, draft.name, draft.category, draft.description, draft.badge, draft.features, draft.images, draft.sizes, draft.colors,
      draft.price_cents, draft.regular_price_cents, draft.stock_quantity, draft.published, draft.featured
    );
  else
    -- Leave stock alone on edits that did not change it, and reject stale manual adjustments.
    update public.catalog_products as product
    set name = draft.name, category = draft.category, description = draft.description,
      badge = draft.badge, features = draft.features, images = draft.images, sizes = draft.sizes, colors = draft.colors,
      price_cents = draft.price_cents, regular_price_cents = draft.regular_price_cents,
      published = draft.published, featured = draft.featured,
      stock_quantity = case when draft.stock_quantity is not distinct from p_original_stock
        then product.stock_quantity else draft.stock_quantity end
    where product.id = p_id and (
      draft.stock_quantity is not distinct from p_original_stock or product.stock_quantity is not distinct from p_original_stock
    );

    if not found then
      raise exception using errcode = 'P0001', message = 'catalog_product_changed';
    end if;
  end if;

  insert into public.catalog_product_internal (product_id, code, purchase_price_cents)
  values (p_id, nullif(pg_catalog.btrim(p_code), ''), p_purchase_price_cents)
  on conflict (product_id) do update
    set code = excluded.code, purchase_price_cents = excluded.purchase_price_cents;

  return p_id;
end;
$$;

revoke all on function public.save_catalog_product(text, boolean, jsonb, text, integer, integer) from public, anon, authenticated;
grant execute on function public.save_catalog_product(text, boolean, jsonb, text, integer, integer) to authenticated;

commit;
