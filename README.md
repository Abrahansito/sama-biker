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

- `src/data/products.ts` contiene los productos, las categorías y las rutas de sus fotos. Las fichas mantienen los identificadores que usaba Angular.
- `src/lib/store.ts` contiene el número de atención y el formato de los mensajes. Confirma el número y los datos del negocio antes de publicar.
- Configura `SITE_URL` con el origen HTTPS público del sitio (sin ruta) antes de compilar para producción. En Vercel se puede usar, como respaldo, `VERCEL_PROJECT_PRODUCTION_URL` si la plataforma expone esa variable. La URL pública se usa para los enlaces de producto y sus metadatos Open Graph.
- WhatsApp abre un mensaje con el nombre, la referencia, el precio y el enlace de la ficha. No adjunta la foto ni envía el mensaje automáticamente. Si WhatsApp muestra una vista previa, utiliza los metadatos de la ficha pública.
