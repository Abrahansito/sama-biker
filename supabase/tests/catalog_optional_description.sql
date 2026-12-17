-- Run only on a disposable database after applying the migrations.
begin;
set local plpgsql.check_asserts = on;

insert into auth.users (id) values ('494232aa-e936-40bf-ac71-e3cd6cb49dfe');
insert into public.catalog_admins (user_id) values ('494232aa-e936-40bf-ac71-e3cd6cb49dfe');
insert into public.catalog_categories (name) values ('Prueba de descripcion');

set local role authenticated;
select set_config('request.jwt.claim.sub', '494232aa-e936-40bf-ac71-e3cd6cb49dfe', true);
select set_config('request.jwt.claims', '{"sub":"494232aa-e936-40bf-ac71-e3cd6cb49dfe","role":"authenticated"}', true);

do $$
declare
  draft jsonb := '{"name":"Producto de prueba","category":"Prueba de descripcion","description":"","price_cents":4000,"published":false,"featured":false,"images":["/imagen/placeholder.webp"],"sizes":[],"colors":[],"features":[]}';
  preserved text := 'Detalle original del producto';
begin
  perform public.save_catalog_product('prueba-con-descripcion', true, draft || jsonb_build_object('description', preserved), null, null, null);
  perform public.save_catalog_product('prueba-sin-descripcion', true, draft, null, null, null);
  assert (select description = '' from public.catalog_products where id = 'prueba-sin-descripcion'), 'An empty description is stored as empty text';

  perform public.save_catalog_product('prueba-sin-descripcion', false, draft || jsonb_build_object('description', repeat('X', 2000)), null, null, null);
  assert (select char_length(description) = 2000 from public.catalog_products where id = 'prueba-sin-descripcion'), 'A description at the limit can be saved';

  begin
    perform public.save_catalog_product('prueba-con-descripcion', false, draft || jsonb_build_object('description', repeat('X', 2001)), null, null, null);
    raise exception 'Expected a description longer than 2000 characters to be rejected';
  exception when check_violation then null;
  end;
  assert (select description = preserved from public.catalog_products where id = 'prueba-con-descripcion'), 'A failed edit preserves the previous description';

  perform public.save_catalog_product('prueba-con-descripcion', false, draft, null, null, null);
  assert (select description = '' from public.catalog_products where id = 'prueba-con-descripcion'), 'An existing description can also be cleared';
end;
$$;

rollback;
