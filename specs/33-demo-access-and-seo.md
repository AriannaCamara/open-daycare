# SPEC 33 — Acceso demo del revisor + SEO/OG

> **Estado:** Aprobado
> **Depende de:** SPEC 01 (usuarios y seed de staff), SPEC 09 (auth y protección de rutas), SPEC 31 (landing en `/`), SPEC 32 (deploy en Vercel)
> **Fecha:** 2026-12-02
> **Objetivo:** Que un revisor entre a la app con un clic desde la landing en una cuenta demo de solo lectura, y que las URLs del proyecto se vean bien al compartirlas en redes o al indexarlas.

## Por qué existe esta spec

SPEC 31 dejó una landing pública y SPEC 32 la publicó, pero el revisor todavía se estrella contra el login: sin credenciales no ve nada del producto. Además, SPEC 31 y SPEC 32 dejaron explícitamente fuera el SEO avanzado (OG image, sitemap, robots), así que compartir el link en WhatsApp o LinkedIn muestra una tarjeta genérica. Esta spec cierra las dos brechas que quedan para que el proyecto esté apto para el portafolio.

## Alcance

**In:**

1. **Cuenta demo de solo lectura**: usuario `demo@opendaycare.dev` con rol nuevo `demo` en `public.user_role`, en la misma guardería que el staff seed. Se entra con un botón; no se muestran credenciales en la UI.
2. **Botón "Explorar la demo"**: en el hero y en el cierre de la landing (`app/page.tsx`) y debajo del formulario en `app/_components/login-form.tsx`. Ejecuta `signInWithPassword` con las credenciales demo y navega a `/staff`.
3. **Enrutamiento del rol demo**: entra al panel staff (`/staff`), nunca a `/family`. Comparte el shell y las vistas de staff en modo solo lectura.
4. **Solo lectura garantizada en la base de datos**: helper `public.is_demo()` y guardas en las policies de escritura que el rol demo sí alcanza. La UI oculta los controles de escritura; la RLS es la garantía real.
5. **Gating de UI en modo solo lectura**: sin composer de publicaciones, sin "Agregar niño", sin "Vincular otro padre", sin like, sin formulario de comentarios, sin edición de cuenta y sin modal de resumen del día.
6. **SEO on-page**: `metadataBase`, plantilla de título, description, Open Graph y Twitter Card; título por ruta pública y por ruta del panel.
7. **OG image**: `app/opengraph-image.tsx` generado en build con la marca Huellitas.
8. **`app/robots.ts` y `app/sitemap.ts`**: rastreo permitido en lo público, denegado en rutas autenticadas; sitemap con `/` y `/login`.
9. **`noindex` explícito** en los layouts de panel y en las rutas autenticadas de nivel raíz (`/account`, `/posts/*`).

**No incluye (fuera de esta spec):**

- Seed adicional de contenido (posts, fotos, resumen del día): se reutiliza el seed existente de SPEC 01/16.
- Registro público o acceso sin contraseña; la demo siempre pasa por `signInWithPassword`.
- Crear la ruta `/add-child` (hoy el link "Editar" del perfil de niño apunta a una ruta inexistente).
- Structured data (JSON-LD), audit de Lighthouse, analytics, Search Console o sitemap con rutas dinámicas.
- Dominio propio, verificación de dominio o CDN.
- Cambios de diseño, copy o esquema visual de la app.
- i18n / multiidioma.

## Modelo de datos

Cambia el enum de rol y agrega una función de seguridad. No crea tablas nuevas.

```sql
-- 1) Valor nuevo en el enum existente (migración aparte, ver Riesgos)
alter type public.user_role add value if not exists 'demo';

-- 2) Helper de solo lectura, mismo patrón que public.is_staff()
create or replace function public.is_demo()
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.users
    where id = (select auth.uid())
      and role = 'demo'
  )
$$;

-- 3) Seed: auth.users + auth.identities (patrón de SPEC 01) y luego
--    public.users.role = 'demo' (handle_new_user fuerza 'parent').
--    uuid fijo: 22222222-2222-4222-a222-222222222222
```

Conveniones:

- Credenciales demo: `demo@opendaycare.dev` / `DemoHuellitas2026`. Son **públicas a propósito** y viven en `app/_data/demo.ts`.
- El rol `demo` no es `staff`: `public.is_staff()` sigue devolviendo `false`, así que todas las policies que exigen `is_staff()` ya bloquean al demo sin tocarlas.
- `can_read_post()` suma `or public.is_demo()` para que el demo lea el feed de todas las salas sin tener hijos vinculados.

Policies que se modifican:

| Tipo | Policy | Cambio |
| --- | --- | --- |
| lectura (función) | `public.can_read_post(uuid)` | `or public.is_demo()` en la rama de permisos |
| lectura | `daily_summaries_select_staff_or_parent` | `or public.is_demo()` |
| lectura | `child_profile_select_staff_or_parent` | `or public.is_demo()` |
| lectura | `child_notes_select_staff_or_parent` | `or public.is_demo()` |
| lectura | `parent_children_select_own_or_staff` | `or public.is_demo()` |
| escritura | `reactions_insert_own` | `and not public.is_demo()` |
| escritura | `comments_insert_own` | `and not public.is_demo()` |
| escritura | `posts_insert_author` | `and not public.is_demo()` |
| escritura | `users_update_own` | `and not public.is_demo()` |

El resto de las escrituras ya está bloqueado: exigen `is_staff()` (`children`, `daily_summaries`, `invitations`), `is_parent_of_child()` (`child_profile`, `child_notes`) o ser autor vía `can_edit_post()` (`post_children`, `post_photos`, `storage.objects`).

## Plan de implementación

1. **Migración `20261202000000_add_demo_role.sql`**: solo `alter type public.user_role add value if not exists 'demo';`. Aplicarla con `apply_migration` por separado. → `select enum_range(null::public.user_role)` incluye `'demo'`.
2. **Migración `20261202000001_demo_read_access.sql`**: `public.is_demo()` (con `revoke execute ... from anon` y `grant execute ... to authenticated`), seed de `demo@opendaycare.dev` (insert en `auth.users` + `auth.identities` + `update public.users set role = 'demo'`) y las 5 lecturas de la tabla anterior. → Con la sesión del demo, `/staff` muestra el feed con los 3 posts seed y la lista de niños.
3. **Migración `20261202000002_demo_readonly.sql`**: `and not public.is_demo()` en las 4 policies de escritura. → `node --env-file=.env.local scripts/verify-demo-readonly.mjs` imprime `OK`.
4. **Panel compartido**: crear `utils/panel-role.ts` con el tipo `PanelRole` (suma `"demo"`), `canAccessStaffPanel()` y `panelForRole()`. `utils/supabase/middleware.ts` los importa y deja de usar su copia local; `/staff` acepta `demo` y `demo` en `/family` redirige a `/staff`. `app/_data/session.ts` usa `PanelRole` como `SessionRole`, agrega `isDemoRole()` y el caso `"Demo"` en `roleLabel()`. → El login del demo cae en `/staff`; `/family` con sesión demo manda a `/staff`.
5. **Gating del feed**: `app/_components/feed-view.tsx` recibe `canEngage: boolean` y no pasa `onToggleLike` / `onAddComment` / `onUpdateComment` / `onDeleteComment` cuando es `false`; `app/_components/post-card.tsx` renderiza el contador de likes como texto cuando no hay `onToggleLike`; `app/_components/comment-section.tsx` renderiza el formulario solo si hay `onAddComment` y los botones Editar/Borrar solo si hay `onUpdateComment`/`onDeleteComment`. `app/staff/page.tsx` pasa `canEngage={!isDemoRole(session?.role ?? null)}`. → Con el demo no hay ni botón de like ni campo de comentario; con el staff nada cambia.
6. **Gating del detalle de post**: `app/_components/post-detail-view.tsx` recibe `canEngage` y oculta el like y el formulario; `app/posts/[id]/page.tsx` lo pasa desde `isDemoRole()` y cambia `isStaffRole(...) ? "staff" : "family"` por `panelForRole(...)`. → El detalle del demo se lee sin poder reaccionar y el botón "Volver" lleva a `/staff`.
7. **Gating del detalle de niño**: `app/_components/parents-panel.tsx` recibe `canEditSummary: boolean` y oculta el botón "Resumen del día" y el `DailySummaryModal`; `app/staff/kids/[id]/page.tsx` lo pasa y además deja de renderizar el link "Editar" cuando `!isStaffRole(...)`. → El detalle del niño muestra datos y padres vinculados, sin botones de escritura.
8. **Gating de la cuenta**: `app/_components/account-view.tsx` recibe `readOnly?: boolean` y oculta las secciones de nombre, notificaciones, contraseña y consentimiento de fotos, conservando "Cerrar sesión"; `app/account/page.tsx` lo pasa desde `isDemoRole()` y usa `panelForRole(...)` para el panel. → El demo ve su cuenta y puede cerrar sesión, no puede editar nada.
9. **Metadata base**: `app/layout.tsx` agrega `metadataBase` desde `NEXT_PUBLIC_APP_URL` (con fallback a `http://localhost:3000`), `title: { default, template: "%s · Huellitas" }`, description, `openGraph` (`type`, `siteName`, `locale: "es_ES"`) y `twitter: { card: "summary_large_image" }`. `app/page.tsx` pasa su título a `title: { absolute: ... }` y agrega `alternates.canonical`; `app/login/page.tsx` pasa a `title: "Iniciar sesión"` para que la plantilla no duplique la marca. → `curl /` y `curl /login` muestran tags OG y un solo "Huellitas" en el título.
10. **Título por ruta**: `export const metadata = { title: "..." }` en `app/staff/page.tsx` ("Feed"), `app/staff/kids/page.tsx` ("Niños"), `app/staff/announcements/page.tsx` ("Avisos"), `app/family/page.tsx` ("Feed"), `app/family/kids/page.tsx` ("Mis hijos"), `app/family/daycare/page.tsx` ("La guardería"), `app/family/daily-summary/page.tsx` ("Resumen del día"), `app/account/page.tsx` ("Mi cuenta") y `app/posts/[id]/page.tsx` ("Publicación"). → Cada ruta responde con su propio `<title>`.
11. **OG image**: crear `app/opengraph-image.tsx` con `ImageResponse` de `next/og`: fondo del tema, `PawIcon`/marca, "Huellitas" y el titular "El día de cada niño, compartido con su familia.", más `export const alt`, `size` (1200×630) y `contentType`. Sin fetch de fuentes externas. → `curl -I /opengraph-image` devuelve `200` y `content-type: image/png`.
12. **robots + sitemap + noindex**: crear `app/robots.ts` (allow `/`; disallow `/staff`, `/family`, `/account`, `/posts`, `/activate-account`, `/reset-password`; `sitemap` apuntando a `/sitemap.xml`) y `app/sitemap.ts` (entradas `/` y `/login`). Agregar `export const metadata = { robots: { index: false } }` a `app/staff/layout.tsx`, `app/family/layout.tsx`, al nuevo `app/posts/layout.tsx` y a `app/account/page.tsx`. → `/robots.txt` y `/sitemap.xml` responden 200 y `/staff` lleva `noindex`.
13. **Botón demo**: crear `app/_data/demo.ts` (constant `DEMO_EMAIL` / `DEMO_PASSWORD` con comentario en español que explica que son públicas) y `app/_components/demo-sign-in.tsx` (client component con `className`, estado de error propio y `signInWithPassword` → `router.push("/staff")` + `router.refresh()`). Usarlo en el hero y en el cierre de `app/page.tsx` y debajo del formulario de `app/_components/login-form.tsx` con `type="button"`. → Un clic en la landing entra al panel staff sin escribir credenciales.
14. **Verificación**: `node --env-file=.env.local scripts/verify-demo-readonly.mjs`, `npm run lint`, `npx tsc --noEmit`, `npm run build`, Playwright (landing 1440/768/375, botón demo, recorrido del panel staff con sesión demo, detalle de niño, detalle de post, Mi cuenta, `/robots.txt`, `/sitemap.xml`, vista fuente con tags OG) y capturas en `.playwright-mcp/`.

## Criterios de aceptación

**Demo**

- [ ] La landing muestra el botón "Explorar la demo" en el hero y en el cierre; `/login` lo muestra debajo del formulario.
- [ ] Presionarlo entra a `/staff` con la sesión de `demo@opendaycare.dev` sin escribir credenciales.
- [ ] Con esa sesión, `/staff` muestra el feed con los 3 posts seed y la lista de niños con sus salas.
- [ ] `/staff/kids/<id>` muestra datos del niño, cuidado, notas y padres vinculados.
- [ ] `/staff/announcements` muestra los avisos y `/posts/<id>` muestra el detalle con sus comentarios.
- [ ] Con esa sesión, `/family` redirige a `/staff` (no hay bucle de redirects).
- [ ] No aparecen "Crear publicación", "Agregar niño" ni "Vincular otro padre".
- [ ] El contador de likes se renderiza como texto (no es un botón) y el formulario de comentarios no aparece en el feed ni en el detalle.
- [ ] "Mi cuenta" del demo no permite editar nombre, notificaciones, contraseña ni consentimiento de fotos; "Cerrar sesión" sigue funcionando.
- [ ] El botón "Resumen del día" no aparece en el detalle de niño.
- [ ] `node --env-file=.env.local scripts/verify-demo-readonly.mjs` termina con `OK`: la sesión demo puede leer `posts`, `children`, `child_profile`, `child_notes`, `daily_summaries` y `parent_children`, e INSERT en `reactions` y `comments`, UPDATE en `users` y UPDATE en `posts` fallan o afectan 0 filas.
- [ ] El login, el panel y las rutas públicas de `staff@opendaycare.dev` y `daniel@test.com` siguen funcionando igual (sin regresiones).

**SEO / OG**

- [ ] `GET /` devuelve `metadataBase` absoluto, `og:title`, `og:description`, `og:image` y `twitter:card`.
- [ ] El `<title>` de `/` es `Huellitas · Guardería Sala Soles` y el de `/login` es `Iniciar sesión · Huellitas` (la marca no se repite).
- [ ] `GET /opengraph-image` devuelve `200` con `content-type: image/png` y dimensiones 1200×630.
- [ ] `GET /robots.txt` permite `/` y deniega `/staff`, `/family`, `/account`, `/posts`, `/activate-account` y `/reset-password`.
- [ ] `GET /sitemap.xml` incluye `/` y `/login`.
- [ ] `GET /staff` (con sesión) incluye `<meta name="robots" content="noindex">`; `/account` y `/posts/<id>` también.
- [ ] Cada ruta del panel responde con su propio `<title>` ("Feed", "Niños", "Avisos", "Mi cuenta", "Publicación").
- [ ] `npm run lint` y `npx tsc --noEmit` sin errores; `npm run build` compila; capturas de la landing y del panel demo en `.playwright-mcp/`.

## Decisiones tomadas y descartadas

**Del usuario:**

1. **Botón "Explorar la demo" (1a)**: descartada una ruta `/demo` abierta sin sesión y descartadas credenciales visibles en la landing — el botón hace login real, así que el revisor recorre la app con las mismas reglas que cualquier usuario.
2. **Cuenta nueva `demo@opendaycare.dev` (2a)**: descartado reusar `staff@opendaycare.dev` o `daniel@test.com`, que son cuentas de prueba del staff y se rotaron en SPEC 30/31.
3. **Solo lectura en la base de datos (3a)**: descartado solo ocultar botones en la UI — cualquiera con las credenciales podría escribir desde la consola.
4. **SEO: OG image + metadata + robots + sitemap (4a)**: descartados structured data (JSON-LD) y audit de Lighthouse, que son otra clase de trabajo.
5. **Sin seed adicional (5a)**: descartado crear posts, fotos o un resumen del día extra; los 3 posts seed, las 3 salas y los datos de contacto alcanzan para mostrar el producto.

**Del implementador:**

6. **Rol `demo` propio en el enum, en vez de reusar `staff`**: con `staff`, `is_staff()` daría escritura en más de 15 policies y habría que tocarlas todas. Con un rol propio, `is_staff()` ya devuelve `false` y solo hacen falta 4 guardas de escritura y 5 permisos de lectura.
7. **El panel del demo es `/staff`, no `/family`**: el panel familiar sin hijos vinculados queda vacío, y el panel staff es el que muestra feed, niños y detalle de niño. Para eso se agregó `canAccessStaffPanel()` en lugar de redefinir `isStaffRole()`, que sigue significando "puede escribir como staff".
8. **`utils/panel-role.ts` compartido**: el proxy y las páginas necesitan la misma regla de enrutamiento. El módulo es puro (sin imports de Supabase) para que el edge runtime lo pueda importar sin arrastrar `app/_data/session.ts`.
9. **Credenciales demo en `app/_data/demo.ts`**: irán en el bundle de todas formas; el comentario en el archivo deja claro que es intencional y que la protección es la RLS, no el secreto.
10. **Gating por ausencia de handlers**: `PostCard` ya recibe `onEdit?`/`onDelete?` opcionales, así que no se agregan props `readOnly` nuevas: simplemente no se pasan `onToggleLike` y los handlers de comentario, y el componente renderiza controles estáticos. Menos props, un solo punto de decisión en `feed-view.tsx`.
11. **`title.template` en el layout y `title.absolute` en la landing**: sin `absolute`, la landing quedaría "Huellitas · Guardería Sala Soles · Huellitas".
12. **`/login` indexable y en el sitemap; los paneles no**: el login es la única otra página pública real, y los paneles están detrás de auth.
13. **OG image con `ImageResponse` en build, no un PNG estático**: el texto queda nítido y los colores salen de los tokens del tema, sin depender de generar un asset a mano. Si el build no puede generarla, se cae a un PNG en `public/`.
14. **El resumen del día queda oculto para el demo, sin vista de solo lectura**: no hay ningún `daily_summaries` seed, así que no habría nada que mostrar. Si en el futuro hay datos, se agrega una tarjeta de solo lectura.
15. **Tres migraciones en lugar de una**: `alter type ... add value` no puede usar el valor nuevo en la misma transacción en que lo crea; separarlo en su propia migración evita el error de Postgres.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| `alter type add value` falla si el valor se usa en la misma transacción | La migración 1 solo contiene el `ALTER TYPE` y se aplica antes que las demás. |
| Falta una policy de lectura → el panel del demo muestra 404 o secciones vacías | El paso 2 se recorre con Playwright (feed, niños, detalle de niño, avisos, detalle de post, cuenta). |
| Falta una policy de escritura → el demo puede escribir desde la consola | El paso 3 introduce `scripts/verify-demo-readonly.mjs`, que se vuelve a correr en la verificación final. |
| `handle_new_user` fuerza `role = 'parent'` y el seed queda como padre | La migración 2 hace `update public.users set role = 'demo'` explícito después del insert. |
| Contraseña del demo expuesta en el bundle | Cuenta nueva, aislada de las de prueba, sin datos propios y bloqueada por RLS; se documenta en el README que no es un secreto. |
| `cacheComponents: true` rechaza `opengraph-image`, `robots` o `sitemap` si usan APIs dinámicas | Los tres son estáticos (solo leen variables de entorno de build); si el build falla, la OG image se reemplaza por un PNG en `public/`. |
| El link "Editar" del perfil de niño apunta a `/add-child`, ruta inexistente | Se oculta para el demo; crear la ruta queda fuera de esta spec. |
| Las políticas nuevas se escriben sobre nombres de policy que otra migración renombró | Los nombres se toman de las migraciones vigentes (`posts_insert_author` de SPEC 29) y se verifica con `\d+` antes de aplicar. |

## What is **not** in this spec

- Registro público, "Solicitar acceso" o demo sin contraseña.
- Seed adicional de posts, fotos o resumen del día.
- Crear `/add-child` o el flujo de edición de un niño.
- Structured data (JSON-LD), audit de Lighthouse, analytics o Search Console.
- Dominio propio, verificación de dominio o CDN.
- Cambios de diseño, copy o paleta de la app.
- i18n / multiidioma.
