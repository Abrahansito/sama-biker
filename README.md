# SAMA BIKERS

Catálogo de repuestos y accesorios para moto, migrado de Angular a Next.js. Las consultas se atienden por WhatsApp; el sitio no procesa pedidos ni pagos.

## Desarrollo local

Requiere Node.js 22 y pnpm 12. En PowerShell, desde este directorio:

```powershell
pnpm.cmd install --frozen-lockfile
pnpm.cmd dev
```

Abre `http://localhost:3000` o la URL que indique Next.js. Para validar los cambios:

```powershell
pnpm.cmd lint
pnpm.cmd build
```

Para ejecutar las pruebas del catálogo, el menú móvil y WhatsApp en Chromium:

```powershell
pnpm.cmd exec playwright install chromium
pnpm.cmd test:e2e
```

## Catálogo y contacto

- `src/data/products.ts` conserva el catálogo de respaldo para desarrollo sin Supabase. Una vez configurada la conexión, la base de datos es la fuente de los productos publicados y las fichas mantienen sus identificadores anteriores.
- `src/lib/store.ts` contiene el número de atención, la ubicación, las redes sociales y el formato de los mensajes. Confirma los datos del negocio antes de publicar.
- Configura `SITE_URL` con el origen HTTPS público del sitio (sin ruta) antes de compilar para producción. En Vercel se puede usar, como respaldo, `VERCEL_PROJECT_PRODUCTION_URL` si la plataforma expone esa variable. La URL pública se usa para los enlaces de producto y sus metadatos Open Graph.
- WhatsApp abre un mensaje con el nombre, la referencia, el precio y el enlace de la ficha. No adjunta la foto ni envía el mensaje automáticamente. Si WhatsApp muestra una vista previa, utiliza los metadatos de la ficha pública.

## Configurar el panel de administración

1. Crea un proyecto Supabase. En su **SQL Editor**, ejecuta una sola vez la migración `supabase/migrations/202612020001_catalog.sql`. Crea el catálogo, las reglas de acceso y el bucket de fotos, y carga los cuatro productos existentes.
2. En **Authentication > Users**, crea o confirma la cuenta que administrará el catálogo. No hay registro público en la aplicación. Autoriza ese usuario desde el **SQL Editor**, sustituyendo el correo por el tuyo:

   ```sql
   insert into public.catalog_admins (user_id)
   select id from auth.users where lower(email) = lower('tu-correo@example.com')
   on conflict do nothing
   returning user_id;
   ```

   La consulta debe devolver el identificador de una cuenta al autorizarla por primera vez. Para un panel privado, desactiva [Allow new users to sign up](https://supabase.com/docs/guides/auth/general-configuration) en la configuración de Auth.

3. Configura `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY` en `.env.local` con la URL del proyecto y la clave `sb_publishable_…`, respectivamente. No uses claves `service_role` ni `sb_secret_…`. Para un despliegue, configura las mismas variables en el alojamiento antes de compilar.
4. Añade `ADMIN_SESSION_SECRET` a `.env.local` y al entorno de producción. Genera un valor privado distinto en cada entorno con `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. No lo subas a GitHub ni uses el prefijo `NEXT_PUBLIC_`.
5. Reinicia `pnpm.cmd dev`, abre `/admin` e inicia sesión. Desde el panel puedes crear, editar, publicar, ocultar y destacar fichas. La primera foto es obligatoria para productos nuevos; las fotos están limitadas a JPG, PNG o WebP de hasta 3 MB.

El público solo puede leer productos publicados. Las cuentas sin permiso no pueden modificar el catálogo. Las fotos subidas al bucket son accesibles por su URL directa, incluso si ocultas la ficha: este bucket es únicamente para imágenes de catálogo, no documentos privados.

El panel vuelve al inicio de sesión tras 15 minutos de inactividad. Solo las interacciones en el panel renuevan ese plazo; navegar por la tienda, recargar la página o dejar una pestaña abierta no lo amplían. Las sesiones anteriores a este cambio requieren iniciar sesión de nuevo.

### Categorías y eliminación de productos

Ejecuta una sola vez `supabase/migrations/202612070001_catalog_categories_and_delete.sql` después de la migración inicial. Si el catálogo ya existe, ejecuta únicamente la migración nueva. Esta registra las categorías de todos los productos actuales, incluso los ocultos, y reserva su creación y la eliminación de fichas a administradores.

- En **Administración > Categorías**, guarda el nombre de la categoría. Después puedes seleccionarla al crear o editar un producto. Una categoría se conserva aunque no tenga productos.
- En **Productos > Acciones**, usa la papelera y confirma. Esto elimina la ficha del catálogo y conserva sus archivos de imagen. Si solo quieres retirarla temporalmente, edítala y desmarca **Publicado**.

### Galería, stock y ofertas

Tras desplegar esta versión, ejecuta una sola vez `supabase/migrations/202612080001_catalog_product_details.sql` en **Supabase > SQL Editor**. Añade el stock, el precio anterior y las tallas y colores. Reclasifica el Faro neblinero LED y la Exploradora LED 3x3 en **Iluminación** si aún conservan sus categorías de origen.

- En **Productos > Nuevo producto** o **Editar**, selecciona hasta 8 fotos de una vez (JPG, PNG o WebP, hasta 3 MB cada una). La primera se muestra en el catálogo. Usa la estrella para elegir la principal y las flechas para ordenar el resto. Las nuevas fotos se guardan en Supabase Storage; la ficha guarda sus referencias en ese orden. Quitar una foto de la ficha no borra el archivo del bucket.
- Si conoces el stock, registra las unidades totales del producto, no por talla o color. `0` muestra **Agotado**; vacío deja la disponibilidad por confirmar. Para una oferta, escribe el precio de venta en **Precio actual** y el precio habitual en **Precio anterior**; el descuento se calcula sin que lo escribas.
- Para vender varios colores de una cinta neón, crea una sola ficha en **Iluminación**, añade las fotos de los colores y escribe los nombres separados por coma en **Colores**. También puedes añadir **Tallas**. El cliente puede elegirlas en la ficha; la consulta por WhatsApp incluye la elección.
- La migración prepara dos borradores con las fotos proporcionadas: **Llanta Kingstone 4.50-12** (S/ 110, dos fotos) y **Cobertor para moto** (S/ 55, tallas S, M, L y XL). Entra en el panel, revisa su disponibilidad y marca **Publicado** cuando estén listos.
