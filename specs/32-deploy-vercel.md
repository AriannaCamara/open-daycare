# SPEC 32 — Deploy en Vercel (producción)

> **Estado:** Implementado
> **Depende de:** SPEC 09 (auth), SPEC 12 (invitaciones), SPEC 30 (reset de contraseña), SPEC 31 (landing en `/`)
> **Fecha:** 2026-12-01
> **Objetivo:** Publicar la app en Vercel bajo un dominio estable para que un revisor pueda abrirla sin entorno local.

## Por qué existe esta spec

Todo corre hoy en `localhost:3000` de la máquina del desarrollador. La landing (SPEC 31) es la primera pantalla que ve un revisor del portafolio, pero nadie fuera de esta máquina puede abrirla. Además, los flujos que dependen de URL (links de invitación y de recuperación de contraseña, `NEXT_PUBLIC_APP_URL`) sólo funcionan en local hasta que exista un dominio publicado.

## Alcance

1. **Proyecto de Vercel**: ya está vinculado (`.vercel/project.json` → proyecto `open-daycare`) y la CLI (`Vercel CLI 64.5.0`) está instalada. Determinar si la integración con GitHub está activa (deploy automático en cada merge) o si el deploy es manual con `vercel --prod` desde `master`.
2. **Variables de entorno en Vercel** (Production y Preview), nunca en el repo:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `NEXT_PUBLIC_APP_URL` → dominio de producción (lo usan los links de invitación y el `redirectTo` de recuperación)
   - `RESEND_API_KEY` (server-side, para el email de invitación)
   - **No** se sube `SUPABASE_SERVICE_ROLE_KEY` ni `SUPABASE_DB_PASSWORD` (no los usa la app en runtime).
3. **Supabase Auth → URL Configuration**: Site URL = dominio de producción y Redirect URLs = `<dominio>/reset-password`, `<dominio>/activate-account`; se conservan las de `localhost:3000` para desarrollo.
4. **Dominio**: por defecto el dominio de Vercel (`open-daycare-*.vercel.app`) para esta spec; si hay dominio propio, se usa ese (decisión del usuario en el paso 1).
5. **Smoke test en el dominio real**: landing sin sesión, login de staff, `/` con sesión → panel por rol, y un flujo de invitación/reset que depende de la URL.
6. **Documentación**: sección "Deploy" en `README.md` (comando, dónde viven las env vars, cómo regenerar `.env.local` si hiciera falta) y `NEXT_PUBLIC_APP_URL` agregado a `.env.local.example`.

**No incluye (fuera de esta spec):**

- Dominio propio comprado, DNS o certificados (salvo que el usuario aporte uno).
- CI/CD más allá de lo que ya haga Vercel Git integration, ambientes de Preview por PR.
- Modo demo / seed de datos públicos.
- SEO avanzado (OG image, sitemap, robots) — SPEC 31 lo dejó explícitamente fuera.
- Monitoring, error tracking, analytics.
- Cambios de funcionalidad de la app (sólo `README.md` y `.env.local.example`).

## Modelo de datos

Ninguno. No toca tablas, políticas ni funciones: es configuración de plataforma (Vercel + Supabase Auth).

## Plan de implementación

1. **Base de Vercel**: verificar vinculación (`vercel project ls`), elegir dominio, setear las 4 env vars y desplegar (`vercel --prod` o merge si Git integration está activa). → `https://<dominio>/` responde 200 y muestra la landing de la SPEC 31 sin sesión.
2. **Auth y URL base en producción**: cargar Site URL y Redirect URLs en Supabase Auth, confirmar `NEXT_PUBLIC_APP_URL` en Vercel. → Login de staff entra a `/staff` en el dominio y `/reset-password` completa el flujo (si algo falla, `query_logs` para confirmar si el email salió).
3. **Invitaciones en producción**: crear una invitación real desde el panel staff. → El link apunta al dominio de producción y el email sale con el remitente que Resend permite en el plan free (si el dominio del remitente no está verificado, queda documentada la limitación y el workaround).
4. **Verificación**: Playwright contra el dominio de producción (landing en 1440/768/375, CTA → `/login`, sesión staff → `/staff`, sesión parent → `/family`), `npm run lint`, `npx tsc --noEmit`, `npm run build`, capturas en `.playwright-mcp/`, sección Deploy en el README.

## Criterios de aceptación

- [x] `https://<dominio>/` responde 200 y muestra la landing sin sesión, sin redirigir a `/login`.
- [x] El CTA "Iniciar sesión" de la landing lleva al login y con `staff@opendaycare.dev` / `StaffTest123!` entra a `/staff` en el dominio de producción.
- [x] Abrir `/` con sesión en producción redirige al panel por rol (`/staff` y `/family`) sin bucle infinito.
- [x] Abrir `/login` con sesión en producción redirige al panel sin bucle.
- [x] Supabase Auth tiene Site URL y Redirect URLs del dominio de producción; el flujo `/reset-password` funciona en ese dominio. — Site URL = `https://open-daycare-three.vercel.app`; Redirect URLs = los dos de producción + los dos de `localhost:3000` (guardado verificado tras recargar, "Total URLs: 4"). El allow list se valida en `/verify`: `evil.example.com` cae al Site URL en vez de redirigir. El flujo `/reset-password` completo ya estaba probado en producción (sin token → "Enlace no válido"; con sesión → formulario → `updateUser` → `/family`).
- [x] `NEXT_PUBLIC_APP_URL` en Vercel coincide con el dominio de producción (los links de invitación y de reset lo usan).
- [x] El email de invitación se envía desde el dominio permitido por Resend (o queda documentada la restricción del plan free y su workaround). — Enviado desde `onboarding@resend.dev` con link a `https://open-daycare-three.vercel.app/activate-account?code=77FEH`; la restricción del plan free (sólo la dirección de prueba de la cuenta) y su workaround quedaron en el README.
- [x] Ninguna variable con prefijo `NEXT_PUBLIC` contiene un secreto y `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_DB_PASSWORD` no están en Vercel.
- [x] La landing se ve bien en 1440, 768 y 375 contra el dominio de producción, sin scroll horizontal.
- [x] `npm run lint` y `npx tsc --noEmit` sin errores; `npm run build` compila; capturas de producción en `.playwright-mcp/`.
- [x] `README.md` documenta el deploy (comando, env vars) y `.env.local.example` incluye `NEXT_PUBLIC_APP_URL`.

## Decisiones tomadas y descartadas

**Del usuario:**

1. **Deploy como siguiente paso**, por encima de modo demo o SEO: es lo que convierte "corre en mi máquina" en algo que un revisor pueda abrir.

**Del implementador:**

2. **Dominio de Vercel por defecto**: no hay dominio propio documentado; usar el dominio `*.vercel.app` del proyecto y dejar el dominio custom como mejora posterior.
3. **Deploy manual (`vercel --prod`) salvo que Git integration ya esté activa**: menos magia, el usuario controla cuándo se publica. Se verifica el estado en el paso 1 y se documenta en el README cuál es el camino.
4. **No subir `SUPABASE_SERVICE_ROLE_KEY`**: ninguna acción de la app la usa en runtime; exponerla en Vercel sólo amplía la superficie de riesgo (la app usa cookies de sesión + RLS, patrón de SPEC 09).
5. **Auth URL Configuration se toca una sola vez, con ambos orígenes**: mantener `localhost:3000` para no romper el desarrollo local.
6. **Configuración de plataforma, no de código**: el único cambio de archivos es `README.md` + `.env.local.example`; todo lo demás vive en dashboards (Vercel, Supabase).

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Falta un Redirect URL en Supabase Auth → login/reset fallan sólo en producción | El paso 2 los configura antes de probar y prueba los dos flujos reales; `query_logs` si el email no sale. |
| Resend no envía desde un dominio no verificado | Paso 3: probar el envío real y documentar la restricción del plan free con su workaround. |
| Falta una env var en Vercel → el build pasa pero el runtime falla | Paso 1 lista las 4 variables; el smoke test del paso 4 las ejercita todas (login, reset, invitación). |
| El proxy (edge) se comporta distinto en Vercel que en local | Los pasos 1 y 4 prueban los redirects de sesión (`/` con sesión, `/login` con sesión) contra el dominio real. |
| Credenciales de prueba rotadas (pasó en SPEC 30 y 31) | Usar las documentadas en SPEC 31: `staff@opendaycare.dev` / `StaffTest123!` y `daniel@test.com` / `ParentTest123!`. |

## What is **not** in this spec

- Dominio propio, DNS, CDN o caching de nivel plataforma.
- Integración con GitHub / pipelines de CI más allá de lo que Vercel haga solo.
- Ambientes de Preview por pull request.
- Modo demo, seed público o acceso de revisor sin credenciales.
- SEO (OG image, sitemap, robots, structured data) y analytics.
- Monitoreo, error tracking, logs de producción.
- Cambios de funcionalidad, diseño o esquema de la base de datos.
