create table public.catalog_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.catalog_admins enable row level security;
revoke all on public.catalog_admins from anon, authenticated;

create function public.is_catalog_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.catalog_admins where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_catalog_admin() from public, anon, authenticated;
grant execute on function public.is_catalog_admin() to authenticated;

create table public.catalog_products (
  id text primary key check (id ~ '^[A-Za-z0-9]+(-[A-Za-z0-9]+)*$' and length(id) <= 80),
  name text not null check (length(trim(name)) between 1 and 120),
  category text not null check (length(trim(category)) between 1 and 60),
  price_cents integer not null check (price_cents between 0 and 99999999),
  badge text check (badge in ('NUEVO', 'OFERTA')),
  description text not null check (length(trim(description)) between 1 and 2000),
  features text[] not null default '{}' check (cardinality(features) <= 12),
  images text[] not null check (cardinality(images) between 1 and 8),
  published boolean not null default false,
  featured boolean not null default false,
  sort_order integer not null default 100,
  created_at timestamptz not null default now()
);

alter table public.catalog_products enable row level security;
revoke all on public.catalog_products from anon, authenticated;
grant select on public.catalog_products to anon, authenticated;
grant insert, update on public.catalog_products to authenticated;

create policy "Read published catalog products"
  on public.catalog_products for select to anon, authenticated
  using (published);

create policy "Catalog admins can read drafts"
  on public.catalog_products for select to authenticated
  using ((select public.is_catalog_admin()));

create policy "Catalog admins can create products"
  on public.catalog_products for insert to authenticated
  with check ((select public.is_catalog_admin()));

create policy "Catalog admins can edit products"
  on public.catalog_products for update to authenticated
  using ((select public.is_catalog_admin()))
  with check ((select public.is_catalog_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 3145728, array['image/jpeg', 'image/png', 'image/webp']);

create policy "Catalog admins can upload product photos"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and (select public.is_catalog_admin()));

create policy "Catalog admins can list product photos"
  on storage.objects for select to authenticated
  using (bucket_id = 'product-images' and (select public.is_catalog_admin()));

create policy "Catalog admins can remove product photos"
  on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and (select public.is_catalog_admin()));

insert into public.catalog_products
  (id, name, category, price_cents, badge, description, features, images, published, featured, sort_order)
values
  ('portacelular-moto', 'Portacelular para moto', 'Portacelular', 5000, 'NUEVO',
    'Soporte de aluminio de alta resistencia con rotación 360°. Ideal para rutas largas, mantiene tu celular seguro ante vibraciones y baches. Compatible con todos los modelos de moto y celulares de hasta 6.7 pulgadas.',
    array['Material: Aleación de aluminio', 'Rotación: 360 grados', 'Compatibilidad: Manubrios de 22 mm a 32 mm', 'Incluye: Llave hexagonal para instalación'],
    array['/imagen/Portacelular para moto.jpg'], true, true, 1),
  ('faro-neblinero', 'Faro neblinero LED', 'Indumentaria', 3500, 'NUEVO',
    'Potente faro LED auxiliar para mejorar la visibilidad en carretera y neblina. Cuenta con proyección dual (luz blanca y amarilla) y cuerpo impermeable IP67.',
    array['Potencia: 3000 lúmenes', 'Voltaje: 12 V a 24 V', 'Modos: Luz fija y estrobo', 'Certificación: IP67 (impermeable)'],
    array['/imagen/Faro neblinero.jpg'], true, true, 2),
  ('Candado-para-moto', 'Candado para moto', 'Candado', 2000, 'OFERTA',
    'Candado para moto pensado como medida adicional de seguridad al estacionar. Consulta las opciones disponibles y cuál se adapta mejor a tu moto y al lugar donde la dejas habitualmente.',
    '{}', array['/imagen/Candado para moto.jpg'], true, true, 3),
  ('Exploradora-led-3x3', 'EXPLORADORA LED 3X3', 'Repuestos', 13000, null,
    'Exploradora LED 3x3 para quienes buscan añadir una luz auxiliar a su moto. Antes de comprarla, consulta si es compatible con tu modelo y qué necesitas para instalarla.',
    '{}', array['/imagen/EXPLORADORA LED 3X3.jpg'], true, true, 4);
