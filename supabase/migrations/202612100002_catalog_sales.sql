begin;

-- Product and seller references are snapshots, so deletions cannot remove a sale.
create table public.catalog_sales (
  request_id uuid primary key,
  created_at timestamptz not null default now(),
  recorded_by uuid not null,
  product_id text not null,
  product_code text,
  product_name text not null,
  quantity integer not null check (quantity between 1 and 99999),
  unit_price_cents integer not null check (unit_price_cents between 0 and 99999999),
  total_cents bigint generated always as (quantity::bigint * unit_price_cents) stored
);

create index catalog_sales_history_idx on public.catalog_sales (created_at desc, request_id desc);

alter table public.catalog_sales enable row level security;
revoke all on public.catalog_sales from public, anon, authenticated;
grant select on public.catalog_sales to authenticated;

create policy "Catalog admins can read sales"
  on public.catalog_sales for select to authenticated
  using ((select public.is_catalog_admin()));

create function public.record_catalog_sale(
  p_request_id uuid,
  p_product_id text,
  p_quantity integer,
  p_unit_price_cents integer
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  sale public.catalog_sales%rowtype;
  product public.catalog_products%rowtype;
  code text;
begin
  if actor is null or not public.is_catalog_admin() then
    raise exception using errcode = '42501', message = 'catalog_admin_required';
  end if;

  if p_request_id is null or p_product_id is null or p_quantity is null or p_quantity not between 1 and 99999
    or p_unit_price_cents is null or p_unit_price_cents not between 0 and 99999999 then
    raise exception using errcode = '22023', message = 'catalog_sale_invalid';
  end if;

  -- Check replays before touching inventory, even if the product has since sold out or been removed.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('catalog-sale:' || p_request_id::text, 0));
  select * into sale from public.catalog_sales where request_id = p_request_id;
  if found then
    if sale.recorded_by <> actor or sale.product_id <> p_product_id
      or sale.quantity <> p_quantity or sale.unit_price_cents <> p_unit_price_cents then
      raise exception using errcode = 'P0001', message = 'catalog_sale_request_conflict';
    end if;
    return sale.request_id;
  end if;

  select * into product from public.catalog_products where id = p_product_id for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'catalog_sale_product_missing';
  end if;
  if product.stock_quantity is null then
    raise exception using errcode = 'P0001', message = 'catalog_sale_stock_unknown';
  end if;
  if product.stock_quantity < p_quantity then
    raise exception using errcode = 'P0001', message = 'catalog_sale_insufficient_stock', detail = product.stock_quantity::text;
  end if;

  select internal.code into code from public.catalog_product_internal as internal where product_id = p_product_id;
  insert into public.catalog_sales (request_id, recorded_by, product_id, product_code, product_name, quantity, unit_price_cents)
  values (p_request_id, actor, product.id, code, product.name, p_quantity, p_unit_price_cents);

  update public.catalog_products set stock_quantity = product.stock_quantity - p_quantity where id = product.id;
  return p_request_id;
end;
$$;

revoke all on function public.record_catalog_sale(uuid, text, integer, integer) from public, anon, authenticated;
grant execute on function public.record_catalog_sale(uuid, text, integer, integer) to authenticated;

commit;
