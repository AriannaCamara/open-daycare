# SPEC 34 — SEO on-page + OG image

> **Estado:** Implementado
> **Depende de:** SPEC 31 (landing en `/`), SPEC 32 (deploy en Vercel), SPEC 33 (modo demo)
> **Fecha:** 2026-12-05
> **Objetivo:** Que las URLs del proyecto se vean bien al compartirlas en redes o al indexarlas: tags OG/Twitter con imagen propia, títulos por ruta, `robots.txt`, `sitemap.xml` y `noindex` en las rutas autenticadas.

## Por qué existe esta spec

SPEC 31 dejó una landing pública y SPEC 32 la publicó, pero SPEC 31/32 dejaron explícitamente fuera el SEO avanzado (OG image, sitemap, robots): compartir el link en WhatsApp o LinkedIn muestra una tarjeta genérica, y las rutas autenticadas se indexarían si alguien las comparte. SPEC 33 cerró la brecha de acceso del revisor; esta cierra la última brecha de presentación para el portafolio.

> **Historia:** esta spec nació como "SPEC 33 — Acceso demo del revisor + SEO/OG". La parte de demo quedó **obsoleta**: SPEC 33 (`specs/33-demo-mode.md`) implementó el modo demo de otra forma (cuenta demo con rol `staff` y escrituras sandbox, server action `loginAsDemo()`, botón "Ver demo"), así que el plan de rol `demo` solo-lectura de la versión vieja se descarta y aquí queda sólo el alcance de SEO/OG.

## Alcance

**In:**

1. **SEO on-page**: `metadataBase`, plantilla de título, description, Open Graph y Twitter Card; título por ruta pública y por ruta del panel.
2. **OG image**: `app/opengraph-image.tsx` generado en build con la marca Huellitas.
3. **`app/robots.ts` y `app/sitemap.ts`**: rastreo permitido en lo público, denegado en rutas autenticadas; sitemap con `/` y `/login`.
4. **`noindex` explícito** en los layouts de panel y en las rutas autenticadas de nivel raíz (`/account`, `/posts/*`).

**No incluye (fuera de esta spec):**

- Structured data (JSON-LD), audit de Lighthouse, analytics, Search Console o sitemap con rutas dinámicas.
- Dominio propio, verificación de dominio o CDN.
- Cambios de diseño, copy o esquema visual de la app.
- Crear la ruta `/add-child` (hoy el link "Editar" del perfil de niño apunta a una ruta inexistente).
- i18n / multiidioma.
- Cualquier cambio de acceso o comportamiento del modo demo (SPEC 33).

## Plan de implementación

1. **Metadata base**: `app/layout.tsx` agrega `metadataBase` desde `NEXT_PUBLIC_APP_URL` (con fallback a `http://localhost:3000`), `title: { default, template: "%s · Huellitas" }`, description, `openGraph` (`type`, `siteName`, `locale: "es_ES"`) y `twitter: { card: "summary_large_image" }`. `app/page.tsx` pasa su título a `title: { absolute: ... }` (hoy es `Huellitas · Guardería Sala Soles`) y agrega `alternates.canonical`; `app/login/page.tsx` pasa a `title: "Iniciar sesión"` (hoy ya incluye `· Huellitas`, que la plantilla duplicaría). `app/reset-password/page.tsx` revisa su título por el mismo motivo. → `curl /` y `curl /login` muestran tags OG y un solo "Huellitas" en el título.
2. **Título por ruta**: `export const metadata = { title: "..." }` en `app/staff/page.tsx` ("Feed"), `app/staff/kids/page.tsx` ("Niños"), `app/staff/announcements/page.tsx` ("Avisos"), `app/family/page.tsx` ("Feed"), `app/family/kids/page.tsx` ("Mis hijos"), `app/family/daycare/page.tsx` ("La guardería"), `app/family/daily-summary/page.tsx` ("Resumen del día"), `app/account/page.tsx` ("Mi cuenta") y `app/posts/[id]/page.tsx` ("Publicación"). → Cada ruta responde con su propio `<title>`.
3. **OG image**: crear `app/opengraph-image.tsx` con `ImageResponse` de `next/og`: fondo del tema, `PawIcon`/marca, "Huellitas" y el titular "El día de cada niño, compartido con su familia.", más `export const alt`, `size` (1200×630) y `contentType`. Sin fetch de fuentes externas. → `curl -I /opengraph-image` devuelve `200` y `content-type: image/png`.
4. **robots + sitemap + noindex**: crear `app/robots.ts` (allow `/`; disallow `/staff`, `/family`, `/account`, `/posts`, `/activate-account`, `/reset-password`; `sitemap` apuntando a `/sitemap.xml`) y `app/sitemap.ts` (entradas `/` y `/login`). Agregar `export const metadata = { robots: { index: false } }` a `app/staff/layout.tsx`, `app/family/layout.tsx`, al nuevo `app/posts/layout.tsx` y a `app/account/page.tsx`. → `/robots.txt` y `/sitemap.xml` responden 200 y `/staff` lleva `noindex`.
5. **Verificación**: `npm run lint`, `npx tsc --noEmit`, `npm run build`, Playwright + `curl` (`/`, `/login`, `/opengraph-image`, `/robots.txt`, `/sitemap.xml`, vista fuente con tags OG, `<title>` por ruta, `noindex` en `/staff`, `/account` y `/posts/<id>`) y capturas en `.playwright-mcp/`. Verificar también en producción tras el deploy (SPEC 32).

## Criterios de aceptación

- [x] `GET /` devuelve `metadataBase` absoluto, `og:title`, `og:description`, `og:image` y `twitter:card`.
- [x] El `<title>` de `/` es `Huellitas · Guardería Sala Soles` y el de `/login` es `Iniciar sesión · Huellitas` (la marca no se repite).
- [x] `GET /opengraph-image` devuelve `200` con `content-type: image/png` y dimensiones 1200×630.
- [x] `GET /robots.txt` permite `/` y deniega `/staff`, `/family`, `/account`, `/posts`, `/activate-account` y `/reset-password`.
- [x] `GET /sitemap.xml` incluye `/` y `/login`.
- [x] `GET /staff` (con sesión) incluye `<meta name="robots" content="noindex">`; `/account` y `/posts/<id>` también.
- [x] Cada ruta del panel responde con su propio `<title>` ("Feed", "Niños", "Avisos", "Mi cuenta", "Publicación").
- [x] El botón "Ver demo" de la landing y el flujo de logout siguen funcionando (sin regresiones de SPEC 33).
- [x] `npm run lint` y `npx tsc --noEmit` sin errores; `npm run build` compila; capturas en `.playwright-mcp/`.

## Decisiones tomadas y descartadas

**Del usuario:**

1. **SEO: OG image + metadata + robots + sitemap**: descartados structured data (JSON-LD) y audit de Lighthouse, que son otra clase de trabajo.
2. **Sitemap mínimo (`/` y `/login`)**: las rutas autenticadas no se indexan; no hay más páginas públicas hoy.
3. **La demo queda fuera**: el acceso del revisor ya está resuelto por SPEC 33; esta spec no toca nada del modo demo.

**Del implementador:**

4. **`title.template` en el layout y `title.absolute` en la landing**: sin `absolute`, la landing quedaría "Huellitas · Guardería Sala Soles · Huellitas".
5. **`/login` indexable y en el sitemap; los paneles no**: el login es la única otra página pública real, y los paneles están detrás de auth.
6. **OG image con `ImageResponse` en build, no un PNG estático**: el texto queda nítido y los colores salen de los tokens del tema, sin depender de generar un asset a mano. Si el build no puede generarla, se cae a un PNG en `public/`.
7. **`noindex` por metadata, no por `<meta>` a mano**: la API de metadata de Next inyecta la etiqueta en todos los renders de la ruta (PPR incluido).
8. **`NEXT_PUBLIC_APP_URL` como `metadataBase`**: es la misma variable que ya usan los links de invitación y de recuperación; en local cae al fallback `http://localhost:3000` y en Vercel al dominio de producción.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| `cacheComponents: true` rechaza `opengraph-image`, `robots` o `sitemap` si usan APIs dinámicas | Los tres son estáticos (solo leen variables de entorno de build); si el build falla, la OG image se reemplaza por un PNG en `public/`. |
| La plantilla de título duplica la marca en rutas que ya la incluyen | Revisar `/login` y `/reset-password` en el paso 1; el criterio de título lo verifica. |
| `NEXT_PUBLIC_APP_URL` apunta a `localhost` en producción → OG image rota | Verificar el valor en Vercel (SPEC 32 lo dejó en el dominio de producción) y comprobar el tag `og:image` absoluto en el deploy. |
| El link "Editar" del perfil de niño apunta a `/add-child`, ruta inexistente | Fuera de alcance (quedó documentado en SPEC 33); no se toca aquí. |
| Las policies o el demo se rompen al tocar layouts de panel | Los cambios de metadata son declarativos; el criterio sin regresiones de SPEC 33 lo verifica. |

## What is **not** in this spec

- Structured data (JSON-LD), audit de Lighthouse, analytics o Search Console.
- Dominio propio, verificación de dominio o CDN.
- Cambios de diseño, copy o paleta de la app.
- Crear `/add-child` o el flujo de edición de un niño.
- Cualquier cambio de acceso, rol o escrituras del modo demo (SPEC 33).
- i18n / multiidioma.
