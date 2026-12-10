-- Run against a disposable database with the migrations applied. This transaction rolls back the fixtures.
begin;
set local plpgsql.check_asserts = on;

insert into auth.users (id) values ('d8e4fbf4-6908-4b73-abf5-f5644e137892');
insert into public.catalog_admins (user_id) values ('d8e4fbf4-6908-4b73-abf5-f5644e137892');
insert into public.catalog_categories (name) values ('Pruebas de venta');

set local role authenticated;
select set_config('request.jwt.claim.sub', 'd8e4fbf4-6908-4b73-abf5-f5644e137892', true);
select set_config('request.jwt.claims', '{"sub":"d8e4fbf4-6908-4b73-abf5-f5644e137892","role":"authenticated"}', true);

do $$
declare
  product text := 'prueba-venta-stock';
  unknown_stock text := 'prueba-venta-por-confirmar';
  request_id uuid := 'b479709f-90eb-4645-af3b-f7f227335524';
  draft jsonb := '{"name":"Producto de prueba","category":"Pruebas de venta","description":"Producto de prueba","price_cents":4000,"stock_quantity":20,"published":true,"featured":false,"images":["/imagen/placeholder.webp"],"sizes":[],"colors":[],"features":[]}';
  sale public.catalog_sales%rowtype;
begin
  perform public.save_catalog_product(product, true, draft, '0007-TEST', 2199, null);
  perform public.save_catalog_product(unknown_stock, true, draft - 'stock_quantity', null, null, null);
  assert (select purchase_price_cents = 2199 and code = '0007-TEST' from public.catalog_product_internal where product_id = product),
    'The administrator can save and read the cost and textual code';

  assert public.record_catalog_sale(request_id, product, 2, 3500) = request_id, 'A sale can be recorded at the negotiated price';
  assert (select stock_quantity = 18 from public.catalog_products where id = product), '20 - 2 must be 18';
  assert public.record_catalog_sale(request_id, product, 2, 3500) = request_id, 'A retry returns the original sale';
  assert (select stock_quantity = 18 from public.catalog_products where id = product), 'A retry must not decrement twice';

  begin
    perform public.record_catalog_sale(request_id, product, 3, 3500);
    raise exception 'Expected a mismatch for the same request ID';
  exception when sqlstate 'P0001' then
    assert sqlerrm = 'catalog_sale_request_conflict', sqlerrm;
  end;

  begin
    perform public.record_catalog_sale('269ea9f4-a073-4b72-a352-f60767f4d3d8', product, 19, 3500);
    raise exception 'Expected an insufficient stock error';
  exception when sqlstate 'P0001' then
    assert sqlerrm = 'catalog_sale_insufficient_stock', sqlerrm;
  end;

  begin
    perform public.record_catalog_sale('269ea9f4-a073-4b72-a352-f60767f4d3d8', unknown_stock, 1, 3500);
    raise exception 'Expected an unknown stock error';
  exception when sqlstate 'P0001' then
    assert sqlerrm = 'catalog_sale_stock_unknown', sqlerrm;
  end;

  begin
    perform public.record_catalog_sale('269ea9f4-a073-4b72-a352-f60767f4d3d8', product, 0, 3500);
    raise exception 'Expected an invalid quantity error';
  exception when invalid_parameter_value then
    assert sqlerrm = 'catalog_sale_invalid', sqlerrm;
  end;

  assert (select count(*) = 1 from public.catalog_sales where product_id in (product, unknown_stock)), 'Rejected sales leave no records';
  assert (select stock_quantity = 18 from public.catalog_products where id = product), 'Rejected sales leave stock intact';
  assert (select stock_quantity is null from public.catalog_products where id = unknown_stock), 'Unknown stock stays unknown';

  draft := draft || '{"name":"Producto renombrado","price_cents":4100}';
  perform public.save_catalog_product(product, false, draft, '0008-TEST', 3000, 20);
  assert (select stock_quantity = 18 from public.catalog_products where id = product), 'Saving a stale form without stock changes preserves the decrement';
  begin
    perform public.save_catalog_product(product, false, draft || '{"stock_quantity":25}', null, null, 20);
    raise exception 'Expected rejection of a stale manual stock adjustment';
  exception when sqlstate 'P0001' then
    assert sqlerrm = 'catalog_product_changed', sqlerrm;
  end;

  select * into sale from public.catalog_sales where product_id = product;
  assert sale.product_name = 'Producto de prueba' and sale.product_code = '0007-TEST'
    and sale.quantity = 2 and sale.unit_price_cents = 3500 and sale.total_cents = 7000, 'History keeps the original sale details';

  begin
    update public.catalog_sales set quantity = 1 where product_id = product;
    raise exception 'Expected sales history to be read-only';
  exception when insufficient_privilege then null;
  end;
end;
$$;

reset role;
set local role anon;

do $$
declare
  published_product jsonb;
begin
  select to_jsonb(product) into published_product from public.catalog_products as product where id = 'prueba-venta-stock';
  assert published_product is not null and not (published_product ?| array['purchase_price_cents', 'code']), 'Published responses do not contain internal fields';

  begin
    perform purchase_price_cents from public.catalog_product_internal;
    raise exception 'Expected anonymous cost access to be denied';
  exception when insufficient_privilege then null;
  end;

  begin
    perform public.record_catalog_sale('8044e84c-7ee2-4d6c-a2d7-3a71b6d80bff', 'prueba-venta-stock', 1, 4000);
    raise exception 'Expected anonymous sale registration to be denied';
  exception when insufficient_privilege then null;
  end;
end;
$$;

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '7876da6a-6362-438a-93af-a14ebbd840a8', true);
select set_config('request.jwt.claims', '{"sub":"7876da6a-6362-438a-93af-a14ebbd840a8","role":"authenticated"}', true);

do $$
begin
  assert not exists (select from public.catalog_product_internal), 'A non-admin cannot read costs';
  assert not exists (select from public.catalog_sales), 'A non-admin cannot see sales history';
  begin
    perform public.record_catalog_sale('8044e84c-7ee2-4d6c-a2d7-3a71b6d80bff', 'prueba-venta-stock', 1, 4000);
    raise exception 'Expected the non-admin sale to be denied';
  exception when insufficient_privilege then
    assert sqlerrm = 'catalog_admin_required', sqlerrm;
  end;
end;
$$;

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'd8e4fbf4-6908-4b73-abf5-f5644e137892', true);
select set_config('request.jwt.claims', '{"sub":"d8e4fbf4-6908-4b73-abf5-f5644e137892","role":"authenticated"}', true);

delete from public.catalog_products where id = 'prueba-venta-stock';
do $$
begin
  assert not exists (select 1 from public.catalog_product_internal where product_id = 'prueba-venta-stock'), 'Deleting a product removes its internal row';
  assert public.record_catalog_sale('b479709f-90eb-4645-af3b-f7f227335524', 'prueba-venta-stock', 2, 3500)
    = 'b479709f-90eb-4645-af3b-f7f227335524', 'A deleted product does not remove its sale or break retries';
end;
$$;

rollback;
