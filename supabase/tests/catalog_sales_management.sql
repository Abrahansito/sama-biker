-- Run only on a disposable database after applying the migrations.
begin;
set local plpgsql.check_asserts = on;

insert into auth.users (id) values ('d772efbc-bf68-4f35-8bfb-60b61b760b24');
insert into public.catalog_admins (user_id) values ('d772efbc-bf68-4f35-8bfb-60b61b760b24');
insert into public.catalog_categories (name) values ('Pruebas de gestión');
insert into public.catalog_products (id, name, category, price_cents, description, images, stock_quantity)
values ('prueba-gestion-stock', 'Producto de gestión', 'Pruebas de gestión', 5000, 'Prueba', array['/imagen/placeholder.webp'], 20);
insert into public.catalog_product_internal (product_id, code) values ('prueba-gestion-stock', '00042-VOID-TEST');

insert into public.catalog_sales (request_id, created_at, recorded_by, product_id, product_code, product_name, quantity, unit_price_cents)
select gen_random_uuid(), starts_at, 'd772efbc-bf68-4f35-8bfb-60b61b760b24', 'prueba-gestion-stock', 'LIM-UT-0007', 'LÁMPARA UT', units, price
from (values
  ('2026-12-10 04:59:59+00'::timestamptz, 1, 1000),
  ('2026-12-10 05:00:00+00'::timestamptz, 2, 4000),
  ('2026-12-11 04:59:59.999999+00'::timestamptz, 3, 2000),
  ('2026-12-11 05:00:00+00'::timestamptz, 4, 1000)
) as fixtures (starts_at, units, price);

set local role authenticated;
select set_config('request.jwt.claim.sub', 'd772efbc-bf68-4f35-8bfb-60b61b760b24', true);
select set_config('request.jwt.claims', '{"sub":"d772efbc-bf68-4f35-8bfb-60b61b760b24","role":"authenticated"}', true);

do $$
declare
  fixture_product text := 'prueba-gestion-stock';
  first_sale uuid := gen_random_uuid();
  blocked_sale uuid := gen_random_uuid();
  history record;
  audit public.catalog_sales%rowtype;
begin
  select * into history from public.get_catalog_sales_history('2026-12-10', '2026-12-10', 'lampara ut', 1, 1);
  assert history.matching_count = 2 and history.confirmed_count = 2 and history.units_sold = 5 and history.total_cents = '14000',
    'Lima day boundaries and accent-insensitive product search must match the totals';
  assert jsonb_array_length(history.sales) = 1, 'Totals must include sales outside the current page';
  select * into history from public.get_catalog_sales_history('2026-12-10', '2026-12-10', 'lim-ut-0007', 2, 1);
  assert history.confirmed_count = 2 and history.total_cents = '14000' and (history.sales->0->>'quantity')::integer = 2,
    'Searching by code and moving to page two must preserve the totals';

  perform public.record_catalog_sale(first_sale, fixture_product, 2, 4500);
  select * into history from public.get_catalog_sales_history(null, null, '00042-void-test', 1, 25);
  assert history.confirmed_count = 1 and history.units_sold = 2 and history.total_cents = '9000', 'Two units sold count as one sale';
  assert (select stock_quantity = 18 from public.catalog_products where id = fixture_product), 'A sale reduces stock';

  assert public.void_catalog_sale(first_sale, '  Compra cancelada  ') = fixture_product, 'Voiding returns the product reference';
  select * into audit from public.catalog_sales where request_id = first_sale;
  assert audit.status = 'voided' and audit.voided_by = auth.uid() and audit.voided_at is not null and audit.void_reason = 'Compra cancelada'
    and audit.total_cents = 9000 and audit.quantity = 2 and audit.recorded_by = auth.uid(), 'Original sale and cancellation audit must remain intact';
  perform public.void_catalog_sale(first_sale, 'No cambiar el motivo original');
  assert (select void_reason = audit.void_reason and voided_at = audit.voided_at from public.catalog_sales where request_id = first_sale),
    'Repeating an annulment must keep the original audit';
  assert (select stock_quantity = 20 from public.catalog_products where id = fixture_product), 'Two cancellations restore stock once';
  select * into history from public.get_catalog_sales_history(null, null, '00042-void-test', 1, 25);
  assert history.matching_count = 1 and history.confirmed_count = 0 and history.units_sold = 0 and history.total_cents = '0'
    and history.sales->0->>'status' = 'voided', 'Voided sales remain visible but never count in confirmed totals';

  perform public.record_catalog_sale(blocked_sale, fixture_product, 2, 4500);
  begin
    perform public.void_catalog_sale(blocked_sale, E'\t\n');
    raise exception 'Expected a required reason';
  exception when invalid_parameter_value then
    assert sqlerrm = 'catalog_sale_void_invalid', sqlerrm;
  end;

  update public.catalog_products set stock_quantity = null where id = fixture_product;
  begin
    perform public.void_catalog_sale(blocked_sale, 'Stock desconocido');
    raise exception 'Expected an unknown stock error';
  exception when sqlstate 'P0001' then
    assert sqlerrm = 'catalog_sale_restore_stock_unknown', sqlerrm;
  end;
  assert (select stock_quantity is null from public.catalog_products where id = fixture_product), 'Unknown stock stays unchanged';

  update public.catalog_products set stock_quantity = 99999 where id = fixture_product;
  begin
    perform public.void_catalog_sale(blocked_sale, 'Stock fuera de límite');
    raise exception 'Expected a stock limit error';
  exception when sqlstate 'P0001' then
    assert sqlerrm = 'catalog_sale_restore_stock_limit', sqlerrm;
  end;
  assert (select stock_quantity = 99999 from public.catalog_products where id = fixture_product), 'Stock stays unchanged when it cannot be restored';

  delete from public.catalog_products where id = fixture_product;
  insert into public.catalog_products (id, name, category, price_cents, description, images, stock_quantity)
  values (fixture_product, 'Producto recreado', 'Pruebas de gestión', 5000, 'Prueba', array['/imagen/placeholder.webp'], 13);
  begin
    perform public.void_catalog_sale(blocked_sale, 'Ficha original eliminada');
    raise exception 'Expected the original product to be missing';
  exception when sqlstate 'P0001' then
    assert sqlerrm = 'catalog_sale_restore_product_missing', sqlerrm;
  end;
  assert (select stock_quantity = 13 from public.catalog_products where id = fixture_product), 'A replacement with the same ID must not receive old stock';
  assert (select status = 'confirmed' and voided_at is null from public.catalog_sales where request_id = blocked_sale),
    'Failed cancellations leave the original sale unchanged';
  perform set_config('sales_test.blocked_sale', blocked_sale::text, true);
end;
$$;

select set_config('request.jwt.claim.sub', '9a17cc61-b4d1-433e-81d0-8115deecde75', true);
select set_config('request.jwt.claims', '{"sub":"9a17cc61-b4d1-433e-81d0-8115deecde75","role":"authenticated"}', true);
do $$
begin
  assert (select matching_count = 0 from public.get_catalog_sales_history(null, null, '', 1, 25)), 'RLS hides both history and totals from non-admins';
  begin
    perform public.void_catalog_sale(current_setting('sales_test.blocked_sale')::uuid, 'No autorizado');
    raise exception 'Expected the non-admin cancellation to be denied';
  exception when insufficient_privilege then
    assert sqlerrm = 'catalog_admin_required', sqlerrm;
  end;
end;
$$;

rollback;
