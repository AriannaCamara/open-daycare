# SPEC 33 — Modo demo público

> **Estado:** Implementado
> **Depende de:** SPEC 09 (auth y protección de rutas), SPEC 16 (publicación de posts de staff), SPEC 31 (landing en `/`)
> **Fecha:** 2026-12-02
> **Objetivo:** Agregar un botón "Ver demo" en la landing que inicia sesión con una cuenta staff demo para que un revisor explore la app poblada sin credenciales propias.

## Por qué existe esta spec

La app está publicada en Vercel (SPEC 32) pero un revisor del portafolio no tiene credenciales: puede ver la landing y el login, y nada más. Todas las pantallas interesantes (feed, panel staff, resumen del día, avisos) están detrás de sesión. Esta spec elimina esa barrera con un acceso de un clic a una guardería de prueba poblada.

## Alcance

1. **Botón "Ver demo" en la landing** (`app/page.tsx`): botón secundario junto al CTA "Iniciar sesión" del hero. Al pulsarlo, una server action inicia sesión con la cuenta demo y redirige a `/staff` (ver decisión 13).
2. **Server action de demo** (`app/_actions/demo.ts`): `loginAsDemo()` usa `signInWithPassword` con `createClient()` de `utils/supabase/server` y luego `redirect("/staff")` (cuenta staff por diseño; ver decisión 13). La contraseña demo no se expone en el bundle del cliente.
3. **Seed de datos demo** (migración `supabase/migrations/20261202*_seed_demo_mode.sql`): crea una guardería con nombre claramente demo y la poblala de punta a punta:
   - 1 daycare ("Guardería Demo"), 1 cuenta staff demo (`demo@opendaycare.dev`).
   - 2 salas, 4–6 niños con nombres ficticios.
   - 6–8 posts cubriendo los tipos del enum `post_type` (`meal`, `nap`, `activity`, `achievement`, `photo`, `announcement` ×2 para los avisos), 1–2 fotos en el post tipo `photo`.
   - Reacciones y comentarios de ejemplo en varios posts.
   - `daily_summaries` de hoy para al menos 2 niños.
   - Filas `post_photos` con paths fijos `demo/<post-id>/<n>.jpg`.
4. **Fotos demo en Storage**: imágenes placeholder locales en `public/demo/` (4–6, uso libre) subidas al bucket privado `post-photos` con un script `scripts/upload-demo-photos.mjs` (service role, sólo local). El feed resuelve las fotos con `createSignedUrls`, por eso deben vivir en el bucket y no servirse desde `/public`.
5. **Reset documentado**: el seed usa UUIDs fijos y `on conflict do nothing`, de modo que un DELETE + INSERT de las mismas filas restaura el estado inicial; el comando queda documentado en el README (sección Demo).

**No incluye (fuera de esta spec):**

- Registro público o acceso sin cuenta (sigue siendo por invitación — SPEC 12).
- Cambios en el proxy o en la protección de rutas.
- ~~Cambios en RLS~~ → **desvío aprobado durante la implementación**: la SPEC 33 introduce el segundo tenant y destapa que varias policies (`children_select`, `rooms_select`, `daily_summaries_*`, `child_profile_select`, `child_notes_select`, `children_insert/update`, branch staff de `posts_insert/update`) no scopeaban por `daycare_id`: la sesión demo leía/escribía datos de la guardería real y viceversa (criterio 6). Se aplicó `20261203120000_scope_rls_by_daycare.sql` (helper `is_staff_of_room` + predicates `is_staff_of_child`/`auth_daycare_id()`), aprobado por el usuario.
- Ambiente, dominio o base de datos separados para el demo (es la misma DB, aislada por `daycare_id`).
- Rate limiting, antispam o límites de escritura para visitadores del demo.
- Limpieza automática de los datos que creen los visitadores (sólo reset manual documentado).
- Credenciales de demo visibles en la landing (se descartó — ver decisiones).

## Modelo de datos

No introduce tablas nuevas. Agrega filas en las tablas existentes vía migración de seed:

```sql
-- UUIDs fijos para que el seed sea idempotente y reseteable
daycare:        'd3000000-0000-4000-8000-00000000d300'  name = 'Guardería Demo'
staff demo:     'd3000000-0000-4000-8000-00000000d301'  email = 'demo@opendaycare.dev'
                public.users.role = 'staff', daycare_id = daycare demo
                auth.users: id fijo, encrypted_password = crypt('DemoTest123!', ...)
                email_confirm = true, aud = 'authenticated'
rooms:          2 filas fijas (p. ej. 'Sala Estrellas', 'Sala Nubes')
children:       4–6 filas (nombres ficticios, birth_date coherente)
posts:          6–8 filas con author_id = staff demo, types repartidos del enum
post_photos:    1–2 filas por post foto, url = 'demo/<post-id>/<n>.jpg' (path en bucket)
reactions/comments: sobre los posts seed, author = staff demo
daily_summaries: 2 filas de hoy (child_id + date únicos)
```

Convención de paths de foto: `demo/<post-id>/<n>.jpg` dentro del bucket `post-photos` (mismo patrón de subida que `uploadPhotos` en `app/_actions/posts.ts`, que usa `<daycareId>/<postId>/...`; aquí el prefijo `demo/` las mantiene separadas de las fotos reales).

## Plan de implementación

1. **Migración de seed**: crear `supabase/migrations/<ts>_seed_demo_mode.sql` con todo el seed (daycare, auth user, staff, salas, niños, posts, fotos filas, engagement, summaries), UUIDs fijos + `on conflict do nothing`; commitear y aplicar vía MCP `apply_migration` con el mismo nombre. → Query de conteo verifica cada tabla poblada.
2. **Fotos**: agregar `public/demo/*.jpg` (4–6 placeholders) y `scripts/upload-demo-photos.mjs` (lee `NEXT_PUBLIC_SUPABASE_URL` + service role de `.env.local`/`.env`); ejecutarlo una vez. → Los paths insertados por la migración existen en el bucket (verificado con una lectura firmada).
3. **Server action**: crear `app/_actions/demo.ts` con `loginAsDemo()`. → Llamada manual redirige a `/staff` con sesión demo.
4. **Botón en la landing**: agregar el form con botón secundario "Ver demo" junto al CTA del hero en `app/page.tsx`. → Clic en la landing lleva a `/staff` sin tipear credenciales.
5. **Verificación**: Playwright (landing con botón, clic → `/staff` con feed/avisos/resumen poblados, crear un post desde el demo, aislamiento de datos, logout), `npm run lint`, `npx tsc --noEmit`, `npm run build`, capturas en `.playwright-mcp/`; documentar cuenta demo y reset en el README.

## Criterios de aceptación

- [x] La landing muestra un botón "Ver demo" junto al CTA "Iniciar sesión" del hero.
- [x] Clic en "Ver demo" inicia sesión y aterriza en `/staff` sin tipear credenciales.
- [x] `/staff` con la sesión demo muestra: al menos 6 posts en el feed (incluyendo 2 avisos), al menos 1 post con foto visible, 1 resumen del día y la lista de niños de las salas demo.
- [x] Las fotos de los posts demo se renderizan (signed URL resuelve, no hay imágenes rotas).
- [x] Se puede crear un post desde el demo y aparece en el feed (escrituras permitidas).
- [x] La sesión demo no ve datos de la guardería real ni viceversa (aislamiento por `daycare_id`). — requirió la migración `20261203120000_scope_rls_by_daycare.sql` (desvío aprobado, ver "No incluye").
- [x] Cerrar sesión del demo vuelve a la landing sin sesión. — el logout (`handleLogout`) era un `router.push("/")` que rebotaba al panel porque el router cacheaba el redirect `/` → panel que había hecho el proxy al iniciar sesión; ahora va por la server action `app/_actions/auth.ts` (`logoutToLanding()`, `signOut()` + `redirect("/")`), usada por el sidebar y por "Mi cuenta".
- [x] La migración es idempotente: re-ejecutar el seed (DELETE + INSERT) restaura los datos sin duplicar filas; el comando está documentado en el README.
- [x] La contraseña demo no aparece en el bundle del cliente (server action, no componente client con credenciales).
- [x] `npm run lint` y `npx tsc --noEmit` sin errores; `npm run build` compila; capturas de landing y panel demo en `.playwright-mcp/`.

## Decisiones tomadas y descartadas

**Del usuario:**

1. **Botón "Ver demo" en la landing con login automático**: elegido sobre rutas públicas de solo lectura (exigía cambios en el proxy y SELECT anónimo en RLS) y sobre mostrar credenciales en la landing para tipearlas a mano (dos pasos manuales y expone la contraseña en la página).
2. **Cuenta de rol staff**: el panel staff ve feed, salas, niños, avisos y resumen — todo el producto en un solo flujo; el panel parent sólo muestra la vista familiar.
3. **Guardería con nombre claramente demo**: distinguible de los datos reales a simple vista para que nadie confunda un post de un visitador con datos del negocio.
4. **Escrituras permitidas (sandbox total)**: más creíble que un demo de solo lectura con botones deshabilitados; el costo (visitadores ensucian la DB) se acepta y se mitiga con el reset documentado.
5. **Fotos desde `/public` subidas a Storage**: elegido sobre posts sin fotos (el feed se ve pobre) y sobre URLs externas (rotan). El origen local vive en `public/demo/`; los bytes terminan en el bucket porque el feed resuelve signed URLs.
6. **Botón secundario junto al CTA principal**: el "Ver demo" no compite con "Iniciar sesión" para el revisor que sí tiene cuenta.
7. **Credenciales documentadas en la spec**: `demo@opendaycare.dev` / `DemoTest123!` queda escrito aquí, igual que las cuentas de prueba de SPEC 31/32.

**Del implementador:**

8. **Server action en vez de componente client**: un client component con `signInWithPassword` pondría la contraseña en el JS público; la server action la mantiene en el servidor (con `@supabase/ssr` la sesión se guarda en cookies). Fallback si `cacheComponents` complica el prerender: cliente con el mismo patrón que `login-form.tsx`.
9. **UUIDs fijos + `on conflict do nothing`**: hace el seed idempotente y permite el reset (DELETE + INSERT de los mismos ids) sin romper referencias entre filas.
10. **Cuenta demo en su propia daycare**: el aislamiento *debía* caer de las policies RLS existentes (SPEC 09/16) sin tocar una línea de política. **Premisa falsa**: con una sola guardería, varias policies usaban `true`/`is_staff()` global y no filtraban por tenant. La migración `20261203120000_scope_rls_by_daycare.sql` (desvío aprobado) cerró la fuga; ver "No incluye" arriba.
11. **Insert directo en `auth.users` en la migración**: patrón estándar de seeds de Supabase (campos `instance_id`, `aud`, `role`, `encrypted_password` con `crypt()`, `email_confirm`); crea la cuenta sin pasar por el flujo de invitación, que es manual y no reproducible.
12. **Mismo patrón de seed que SPEC 31**: migración en `supabase/migrations/` con comentario de cabecera, commiteada primero y aplicada con `apply_migration` (regla obligatoria del repo).
13. **`loginAsDemo` redirige a `/staff`, no a `/`**: la spec original decía `redirect("/")` y que el proxy lo llevara al panel por rol, pero esa rebote desincronizaba el history del App Router (URL en `/` con el árbol de `/staff`; ver hallazgos). Como la cuenta demo es staff por diseño (decisión 2), el redirect directo es equivalente y determinista.
14. **Logout como server action** (`app/_actions/auth.ts` → `logoutToLanding()`): `router.push("/")` después de `signOut()` reaprovechaba el redirect `/` → panel que el router cacheó durante el login y el usuario quedaba en el panel con la sesión cerrada. `redirect()` desde el servidor sí resuelve `/` de verdad (con la sesión ya borrada, la landing estática). Evita además el warning de `@next/next/no-location-assign-relative-destination` que deja `window.location.assign("/")`.
15. **Nombre de guardería por sesión**: `fetchDaycareDisplayName()` lee `daycares.name` con RLS en cada render de feed/sidebar; ante un error se muestra el fallback "Guardería" en vez de romper el panel (dato de display, no de negocio).

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Un visitador borra o ensucia los datos demo | Reset documentado en el README con UUIDs fijos; el seed inicial es reproducible. |
| Credenciales demo públicas → abuso | Es intencional; la cuenta está aislada en su daycare; si hay abuso se rota la contraseña como en SPEC 31. |
| Server action en la landing rompe el prerender estático con `cacheComponents` | Si el build falla, fallback a client component con el patrón de `login-form.tsx` (decisión 8). |
| Fotos no subidas → posts sin imagen | El paso 2 verifica la lectura firmada antes de cerrar; criterio explícito de "sin imágenes rotas". |
| Script de fotos usa `SUPABASE_SERVICE_ROLE_KEY` | Corre sólo en local; nunca se sube a Vercel (regla de SPEC 32). |
| Seed parcial si una FK falla a mitad de migración | Migración en una transacción con los inserts en orden de dependencia; verificación por conteo en el paso 1. |

## Hallazgos fuera de alcance (no bloquean)

- **Marca "Sala Soles" hardcodeada en la UI — parcialmente resuelto**: el feed (`GUARDERÍA · …`) y el subtítulo de la sidebar ya traen `daycares.name` por sesión (`fetchDaycareDisplayName` + `daycareShortName` en `app/_data/daycare.ts`, acotado por RLS): la sesión demo ve "Guardería Demo" y la real "Guardería Sala Soles". Quedan estáticos la landing (`app/page.tsx`), el login (`app/_components/login-form.tsx`) y el metadata de `app/layout.tsx`: son páginas públicas de la guardería real, no de la sesión — queda para una spec de branding.
- **`redirect("/")` desde una server action + redirect del proxy desincroniza el history**: con `loginAsDemo()` haciendo `redirect("/")`, el cliente aplicaba el árbol de `/staff` pero la URL quedaba en `/` (ningún request posterior). Se resolvió redirigiendo directo a `/staff` (decisión 13); es un comportamiento de Next 16 + `proxy` no documentado.

## What is **not** in this spec

- SEO (OG image, sitemap, robots) — queda para SPEC 34.
- Registro público o "Solicitar acceso".
- Ambiente/demo aislado (otra DB, otro dominio, otro proyecto Vercel).
- Límites de uso, rate limiting o limpieza automática de datos de visitadores.
- Cambios en el proxy, RLS, diseño del login o del panel.
- Dominio propio o cambios de plataforma (SPEC 32 lo dejó fuera también).
