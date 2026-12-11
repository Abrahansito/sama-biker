begin;

alter table public.catalog_sales
  add column status text not null default 'confirmed',
  add column voided_at timestamptz,
  add column voided_by uuid,
  add column void_reason text,
  add column inventory_product_id text references public.catalog_products (id) on delete set null,
  add constraint catalog_sales_void_audit_check check (
    (status = 'confirmed' and voided_at is null and voided_by is null and void_reason is null)
    or (status = 'voided' and voided_at is not null and voided_by is not null
      and void_reason is not null and char_length(void_reason) between 1 and 300 and void_reason ~ '[^[:space:]]')
  );

-- Only attach old sales to products that already existed when the sale was recorded.
update public.catalog_sales as sale
set inventory_product_id = product.id
from public.catalog_products as product
where sale.product_id = product.id and product.created_at <= sale.created_at;

create index catalog_sales_inventory_product_idx on public.catalog_sales (inventory_product_id)
  where inventory_product_id is not null;

-- Keep the stock reference separate from the immutable product snapshot.
create function public.link_catalog_sale_inventory()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.inventory_product_id := new.product_id;
  return new;
end;
$$;

revoke all on function public.link_catalog_sale_inventory() from public, anon, authenticated;
create trigger catalog_sales_link_inventory before insert on public.catalog_sales
  for each row execute function public.link_catalog_sale_inventory();

create function public.get_catalog_sales_history(
  p_from date,
  p_to date,
  p_query text,
  p_page integer,
  p_page_size integer
)
returns table (sales jsonb, matching_count bigint, confirmed_count bigint, units_sold bigint, total_cents text)
language sql
stable
security invoker
set search_path = ''
as $$
  with criteria as (
    select left(translate(lower(btrim(coalesce(p_query, ''))), 'ÁÉÍÓÚÜÑáéíóúüñ', 'aeiouunaeiouun'), 120) as needle,
      greatest(1, least(coalesce(p_page_size, 25), 100)) as page_size
  ), filtered as (
    select sale.request_id, sale.created_at, sale.product_code, sale.product_name, sale.quantity,
      sale.unit_price_cents, sale.total_cents, sale.status, sale.voided_at, sale.void_reason
    from public.catalog_sales as sale
    cross join criteria
    where (p_from is null or sale.created_at >= (p_from::timestamp at time zone 'America/Lima'))
      and (p_to is null or sale.created_at < ((p_to + 1)::timestamp at time zone 'America/Lima'))
      and (criteria.needle = ''
        or strpos(translate(lower(sale.product_name), 'ÁÉÍÓÚÜÑáéíóúüñ', 'aeiouunaeiouun'), criteria.needle) > 0
        or strpos(translate(lower(coalesce(sale.product_code, '')), 'ÁÉÍÓÚÜÑáéíóúüñ', 'aeiouunaeiouun'), criteria.needle) > 0)
  ), page_rows as (
    select * from filtered order by created_at desc, request_id desc
    limit (select page_size from criteria)
    offset (greatest(1, least(coalesce(p_page, 1), 99999)) - 1) * (select page_size from criteria)
  )
  select coalesce((select jsonb_agg(to_jsonb(row) order by row.created_at desc, row.request_id desc) from page_rows as row), '[]'::jsonb),
    count(*), count(*) filter (where filtered.status = 'confirmed'),
    coalesce(sum(filtered.quantity) filter (where filtered.status = 'confirmed'), 0),
    coalesce(sum(filtered.total_cents) filter (where filtered.status = 'confirmed'), 0)::text
  from filtered;
$$;

revoke all on function public.get_catalog_sales_history(date, date, text, integer, integer) from public, anon, authenticated;
grant execute on function public.get_catalog_sales_history(date, date, text, integer, integer) to authenticated;

create function public.void_catalog_sale(p_request_id uuid, p_reason text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  reason text := regexp_replace(coalesce(p_reason, ''), '^[[:space:]]+|[[:space:]]+$', '', 'g');
  inventory_id text;
  sale public.catalog_sales%rowtype;
  product public.catalog_products%rowtype;
begin
  if actor is null or not public.is_catalog_admin() then
    raise exception using errcode = '42501', message = 'catalog_admin_required';
  end if;
  if p_request_id is null or char_length(reason) not between 1 and 300 then
    raise exception using errcode = '22023', message = 'catalog_sale_void_invalid';
  end if;

  -- Match the lock order of product deletions, which also clear the stock reference on sales.
  select inventory_product_id into inventory_id from public.catalog_sales where request_id = p_request_id;
  if inventory_id is not null then
    select * into product from public.catalog_products where id = inventory_id for update;
  end if;
  select * into sale from public.catalog_sales where request_id = p_request_id for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'catalog_sale_missing';
  end if;
  if sale.status = 'voided' then
    return sale.product_id;
  end if;

  if product.id is null or sale.inventory_product_id is distinct from product.id then
    raise exception using errcode = 'P0001', message = 'catalog_sale_restore_product_missing';
  end if;
  if product.stock_quantity is null then
    raise exception using errcode = 'P0001', message = 'catalog_sale_restore_stock_unknown';
  end if;
  if product.stock_quantity + sale.quantity > 99999 then
    raise exception using errcode = 'P0001', message = 'catalog_sale_restore_stock_limit';
  end if;

  update public.catalog_products set stock_quantity = product.stock_quantity + sale.quantity where id = product.id;
  update public.catalog_sales set status = 'voided', voided_at = clock_timestamp(), voided_by = actor, void_reason = reason
  where request_id = p_request_id;
  return sale.product_id;
end;
$$;

revoke all on function public.void_catalog_sale(uuid, text) from public, anon, authenticated;
grant execute on function public.void_catalog_sale(uuid, text) to authenticated;

commit;
