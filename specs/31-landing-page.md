# SPEC 31 — Landing page pública en `/`

> **Estado:** Implementado
> **Depende de:** SPEC 09 (auth y protección de rutas), SPEC 22 (rebrand Huellitas)
> **Fecha:** 2026-12-01
> **Objetivo:** Crear una landing page pública en la raíz `/` que presente Huellitas a un visitante sin sesión y lo lleve a `/login`, sin romper el redirect al panel por rol cuando ya hay sesión.

## Por qué existe esta spec

Hoy no existe `app/page.tsx`: la raíz `/` nunca renderiza, el proxy la usa solo como trampolín hacia el panel por rol. Un visitante del portafolio que abre la app sin credenciales cae directo en el login, sin ver nunca qué hace el producto. La landing es la primera pantalla que ve un revisor.

## Alcance

1. **Página en la raíz** (`app/page.tsx`): server component estático (sin datos, sin `"use client"`) con `metadata` propio (title `Huellitas · Guardería Sala Soles` + description). Estructura:
   - **Hero**: marca (`BRAND_NAME` + `PawIcon` de `app/_components/brand.tsx`), el titular del login ("El día de cada niño, compartido con su familia."), el subtítulo ("Publicá momentos, gestioná las salas y mantené a las familias cerca, desde un solo lugar."), CTA primario "Iniciar sesión" → `/login` y la nota "🌿 Guardería Sala Soles".
   - **Sección de features**: 3–4 tarjetas con lo que la app ya hace (feed con momentos, resumen del día, avisos, fotos y comentarios), en pasteles del tema actual.
   - **Cierre**: repetición del CTA a `/login` y aclaración "Las cuentas se crean por invitación." (no hay registro público).
   - **Footer**: marca + año.
2. **Guard de rutas** (`utils/supabase/middleware.ts`): `/` entra en `PUBLIC_PATHS` y en `SESSION_EXEMPT_PATHS`, para que:
   - Sin sesión en `/` → renderiza la landing (hoy lo manda a `/login`).
   - Con sesión en `/` → no entra en el branch "sesión en ruta pública → `/`" (eso crearía un loop infinito `/` → `/`) y cae en el redirect existente `pathname === "/"` → panel por rol.
3. El resto del proxy no cambia: `/login` con sesión sigue yendo a `/`, y de ahí al panel.

**No incluye (fuera de esta spec):**

- Registro público (las cuentas siguen siendo por invitación — SPEC 12).
- Páginas de marketing adicionales (pricing, blog, docs) ni SEO avanzado (sitemap, OG image, structured data).
- Cambios en el diseño del login o del panel.
- Analytics, cookies banner o A/B testing.
- Idiomas / i18n.

## Modelo de datos

Esta spec no introduce datos nuevos. Es una página estática sin fetch: no toca tablas, ni server actions, ni Storage.

## Plan de implementación

1. **Proxy + página mínima**: crear `app/page.tsx` con hero (marca, titular, subtítulo, CTA a `/login`) y metadata; agregar `/` a `PUBLIC_PATHS` y a `SESSION_EXEMPT_PATHS` en `utils/supabase/middleware.ts`. → Sin sesión, `/` muestra el hero en vez de redirigir; con sesión, `/` sigue cayendo en el panel por rol sin loop (verificar staff y parent).
2. **Sección de features**: añadir las tarjetas de features y el cierre con CTA + nota de invitación. → La página completa se ve en 1440; el CTA lleva a `/login`.
3. **Footer y responsive**: footer con marca/año y ajustes para 768 y 375 (hero apilado, tarjetas en columna). → La landing se ve completa en los tres tamaños sin scroll horizontal.
4. **Verificación**: Playwright (landing sin sesión en 1440/768/375, CTA → `/login`, con sesión `/` → panel por rol para staff y parent), `npm run lint`, `npx tsc --noEmit`, `npm run build`, capturas en `.playwright-mcp/`.

## Criterios de aceptación

- [x] Abrir `/` sin sesión muestra la landing (no redirige a `/login` ni a ningún otro lado).
- [x] El CTA "Iniciar sesión" navega a `/login` y el formulario funciona igual que antes.
- [x] Abrir `/` con sesión de staff redirige a `/staff`.
- [x] Abrir `/` con sesión de parent redirige a `/family`.
- [x] `/login` con sesión sigue redirigiendo (a `/` y de ahí al panel) sin bucle infinito.
- [x] La landing presenta al menos 3 features reales de la app (feed, resumen del día, avisos o fotos).
- [x] El CTA explica que las cuentas son por invitación (no hay botón de registro).
- [x] `metadata` de la página define title y description propios (distintos del layout).
- [x] La landing se ve bien en 1440, 768 y 375 sin scroll horizontal.
- [x] `npm run lint` y `npx tsc --noEmit` sin errores; `npm run build` compila; capturas 1440/768/375 en `.playwright-mcp/`.

## Decisiones tomadas y descartadas

**Del usuario:**

1. **Landing como siguiente spec**: elegida por encima de modo demo, deploy en Vercel o landing + demo juntas, por ser lo primero que ve un revisor del portafolio.
2. **CTA único a `/login`**: descartado un botón "Crear cuenta" — no existe registro público (SPEC 12 es por invitación) y un botón que no lleva a ninguna parte rompe la confianza del revisor.
3. **Sin datos ni sesión**: descartado cualquier fetch o server action; la página es 100% estática para que sea rápida y no necesite Suspense (regla de `cacheComponents`).

**Del implementador:**

4. **`/` en `SESSION_EXEMPT_PATHS`**: sin esto, el proxy haría `hasSession && isPublic` → redirect a `/` en un loop infinito (la raíz sería pública y con sesión al mismo tiempo). Con la excepción, el flujo cae en el redirect ya existente `pathname === "/"` → panel por rol, que no se toca.
5. **Server component sin `"use client"`**: no hay estado ni interacción más allá de un `<Link>`; menos JS en el bundle y compatible con prerender estático.
6. **Mismo copy que el login**: el titular y subtítulo se reutilizan tal cual del hero de `login-form.tsx` (aunque ahí viven como JSX plano) para mantener una sola voz de marca; se decidió duplicar el texto en la landing en vez de extraerlo a un componente compartido, para no tocar el login en esta spec.
7. **Diseño nuevo inspirado en el hero del login**: no existe mockup de landing en `references/pantallas/` (`index.dc.html` es solo un índice de prototipos, no una pantalla); se sigue la paleta del tema (`--color-accent`, gradientes del hero de login, `font-display`) para que sea coherente.
8. **Migración `reset_test_passwords` (verificación con sesión)**: la verificación de los criterios "con sesión" necesitaba credenciales y ninguna funcionaba (SPEC 30 rotó la contraseña del staff y el parent de prueba no tenía contraseña propia). Con autorización del usuario se creó `supabase/migrations/20261201194221_reset_test_passwords.sql`: restaura `staff@opendaycare.dev` → `StaffTest123!` y fija `daniel@test.com` → `ParentTest123!`; la cuenta personal (`ariannaisabel795@gmail.com`, contraseña `12345678` de la SPEC 12) no se tocó.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Loop de redirects en `/` si se omite la excepción de sesión | El paso 1 lo prueba explícitamente con sesión de staff y parent antes de avanzar. |
| `cacheComponents: true` falla por datos uncached fuera de Suspense | La página no hace fetch; si algún día lo hace, va dentro de `<Suspense>`. |
| Copy de features que no coincide con lo que la app realmente hace | Las features listadas existen (SPEC 06/17/23/27/28) y se verifican en vivo durante el paso 4. |

## What is **not** in this spec

- Registro público o "Solicitar acceso" (flujo de invitaciones de SPEC 12).
- Páginas adicionales de marketing (pricing, blog, docs, changelog).
- SEO avanzado: sitemap, robots.txt, OG image, structured data.
- Analytics, banner de cookies, A/B testing.
- Cambios en el login, el panel o el proxy más allá de las dos listas de rutas.
