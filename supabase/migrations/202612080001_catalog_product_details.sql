begin;

alter table public.catalog_products
  add column stock_quantity integer check (stock_quantity between 0 and 99999),
  add column regular_price_cents integer check (regular_price_cents > price_cents and regular_price_cents <= 99999999),
  add column sizes text[] not null default '{}' check (cardinality(sizes) <= 12 and array_position(sizes, null) is null),
  add column colors text[] not null default '{}' check (cardinality(colors) <= 12 and array_position(colors, null) is null);

insert into public.catalog_categories (name)
values ('Iluminación'), ('Llantas'), ('Cobertores')
on conflict do nothing;

update public.catalog_products as product
set category = category.name
from public.catalog_categories as category
where lower(category.name) = 'iluminación'
  and ((product.id = 'faro-neblinero' and lower(product.category) = 'indumentaria')
    or (product.id = 'Exploradora-led-3x3' and lower(product.category) = 'repuestos'));

-- Keep the supplied products as drafts until the administrator confirms availability.
insert into public.catalog_products (id, name, category, price_cents, description, features, images, sizes)
select draft.id, draft.name, category.name, draft.price_cents, draft.description, draft.features, draft.images, draft.sizes
from (values
  ('llanta-kingstone-4-50-12', 'Llanta Kingstone 4.50-12', 'llantas', 11000,
    'Llanta Kingstone en medida 4.50-12. Consulta si es compatible con tu vehículo.',
    array['Marca: Kingstone', 'Medida: 4.50-12'],
    array['/imagen/llanta-kingstone-450-12.webp', '/imagen/llanta-kingstone-450-12-detalle.webp'], array[]::text[]),
  ('cobertor-para-moto', 'Cobertor para moto', 'cobertores', 5500,
    'Cobertor para moto con bolsa de almacenamiento. Consulta qué talla se ajusta mejor a tu modelo.',
    array['Incluye: bolsa de almacenamiento'], array['/imagen/cobertor-moto.webp'], array['S', 'M', 'L', 'XL'])
) as draft (id, name, category, price_cents, description, features, images, sizes)
join public.catalog_categories as category on lower(category.name) = draft.category
on conflict (id) do nothing;

commit;
