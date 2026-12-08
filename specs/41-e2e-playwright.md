# SPEC 41 — E2E con Playwright

> **Estado:** Implementado
> **Depende de:** SPEC 40 (tests unitarios), SPEC 39 (CI)
> **Fecha:** 2026-12-08
> **Objetivo:** Agregar tests end-to-end con Playwright que recorran la app real (landing → login → feed staff → publicar → feed familia), correrlos en el CI y dejar la demo verificada de punta a punta.

## Por qué existe esta spec

La SPEC 40 cubrió la lógica pura con unit tests: nadie verifica hoy que los flujos completos funcionen. Un E2E que hace clic en la app es la señal más fuerte de calidad para el portafolio: prueba que la demo real (login, roles, RLS, publicación) no está rota, y queda visible como job de CI. Además, las specs 38/39/40 construyeron el andamiaje (README, CI, unit tests) que esta cierra.

## Alcance

**In:**

1. **`@playwright/test` como devDependency** con `playwright.config.ts`:
   - solo Chromium (sin matriz de navegadores),
   - `testDir: "e2e"`,
   - `baseURL` desde `E2E_BASE_URL` (default `http://localhost:3000`),
   - `webServer` que levanta `npm run build && npm start` (la suite corre contra un build de producción, no `next dev`),
   - reporter `html` + `github` en CI.
   - Script `"test:e2e": "playwright test"` en `package.json`.
2. **Suite smoke en `e2e/`** (un archivo por flujo):
   - `landing.spec.ts` — la landing carga y el botón **"Ver demo"** (server action `loginAsDemo`) entra al panel staff con los posts del seed.
   - `auth.spec.ts` — login con credenciales demo → `/staff`; visitar `/staff` sin sesión redirige a `/login`; "Cerrar sesión" vuelve a la landing.
   - `staff-feed.spec.ts` — crear un post con marcador `[e2e]` → aparece en el feed → borrarlo desde su menú → ya no aparece (el test se limpia a sí mismo).
   - `family-feed.spec.ts` — login con la cuenta familia demo → `/family` muestra al hijo y su feed → la reacción (corazón) se puede marcar y desmarcar sin dejar residuo.
3. **Cuenta familia demo (migración)**: hasta ahora solo existe la cuenta staff (`demo@opendaycare.dev`). Se crea `supabase/migrations/<timestamp>_seed_demo_family.sql` con el mismo patrón idempotente de la SPEC 33:
   - `familia@opendaycare.dev` / `FamiliaTest123!`, uuid fijo `d3000000-0000-4000-8000-00000000d302`,
   - `role = 'parent'`, `daycare_id` del daycare demo (por metadata, como ya hace el trigger),
   - fila `parent_children` hacia **Valentina Ruiz** (`...d320`) para que la RLS le muestre sus posts,
   - `on conflict do nothing` + normalización de tokens de `auth.users` (mismo fix que la seed staff).
4. **CI**: job `e2e` **nuevo y separado** en `.github/workflows/ci.yml` (el job `ci` actual queda intacto): checkout → Node 20 con cache npm → `npm ci` → `npx playwright install --with-deps chromium` → `npx playwright test` → `actions/upload-artifact` con `playwright-report/` **solo si falla**.
5. **Housekeeping**: `test-results/`, `playwright-report/` y `playwright/.cache/` en `.gitignore`; actualizar el bloque Commands de `AGENTS.md` (hoy dice "No test runner is configured").

**No incluye (fuera de esta spec):**

- **Matriz de navegadores** (Firefox/WebKit) y **visual regression** — otra spec si se quiere.
- **Tests contra la demo de Vercel** — los tests corren contra un build local; producción se deployea aparte.
- **Tests de componentes (Testing Library)** — SPEC aparte.
- **Coverage de E2E / thresholds.**
- **Flujos de invitación/activación y recuperación de contraseña** — requieren envío de emails; quedan para después.

## Modelo de datos / archivos

```
@playwright/test                 # nuevo (devDependency)
playwright.config.ts             # nuevo (config del runner)
e2e/landing.spec.ts              # nuevos (4 archivos)
e2e/auth.spec.ts
e2e/staff-feed.spec.ts
e2e/family-feed.spec.ts
supabase/migrations/<ts>_seed_demo_family.sql   # nuevo (cuenta familia demo)
.github/workflows/ci.yml         # modificado (job e2e)
package.json                     # modificado (devDep + script test:e2e)
.gitignore                       # modificado (artifacts de Playwright)
AGENTS.md                        # modificado (sección Commands)
```

## Plan de implementación

1. **Instalar Playwright**: `npm install -D @playwright/test` + `npx playwright install chromium`. → `npx playwright --version` responde.
2. **`playwright.config.ts`** (Chromium, `testDir: e2e`, baseURL, `webServer: npm run build && npm start`). → `npx playwright test` dice "No tests found" sin explotar.
3. **Migración de la cuenta familia**: escribir el SQL, commitearlo, aplicarlo con MCP `apply_migration` (mismo nombre que el archivo) y verificar con query que `auth.users` + `public.users` + `parent_children` existen. → Login manual con `familia@opendaycare.dev` entra a `/family`.
4. **`landing.spec.ts` + `auth.spec.ts`** → `npx playwright test` en verde con estos dos.
5. **`staff-feed.spec.ts`** (crear + borrar post con marcador `[e2e]`) → verde; confirmar que no quedó nada en la demo.
6. **`family-feed.spec.ts`** (login familia, feed, like) → verde con toda la suite.
7. **CI**: job `e2e` en `ci.yml` + artifacts en fallo + `.gitignore`. → El YAML es válido y `ci` original no cambió.
8. **Verificación final**: `npm test`, `npx tsc --noEmit`, `npm run lint` y `npm run test:e2e` en verde; `AGENTS.md` actualizado.

## Criterios de aceptación

- [x] Existe `playwright.config.ts`, `@playwright/test` está en `devDependencies` y `testDir` es `e2e/`.
- [x] `npm run test:e2e` levanta un build de producción vía `webServer` y termina en verde.
- [x] Test de landing: el botón "Ver demo" entra al panel staff con los posts del seed.
- [x] Test de protección de rutas: `/staff` sin sesión redirige a `/login`.
- [x] Test de login y logout con las credenciales demo.
- [x] Test staff: crea un post marcado `[e2e]`, aparece en el feed, lo borra y desaparece (sin residuo en la demo).
- [x] Test familia: login con `familia@opendaycare.dev` → `/family` muestra al hijo y sus posts, y la reacción se marca/desmarca.
- [x] La migración de la cuenta familia está en `supabase/migrations/`, commiteada y aplicada vía MCP (verificada con query de prueba).
- [x] `ci.yml` tiene el job `e2e` con upload del reporte solo en fallo, y el job `ci` original sigue con lint → typecheck → test → build.
- [x] `test-results/` y `playwright-report/` están en `.gitignore`.
- [x] `npm test` (unit), `npx tsc --noEmit` y `npm run lint` siguen en verde.
- [x] `AGENTS.md` ya no dice "No test runner is configured" y documenta `npm run test:e2e`.
- [x] No se modificó `.github/workflows/opencode.yml` ni la lógica de la app (los tests no tocan `app/` ni `components/`).

## Decisiones tomadas y descartadas

**Del usuario:**

1. **Playwright como E2E.** Estándar de la industria, mismo motor que el MCP ya usado en el repo, `webServer` integrado. *Descartado:* Cypress (más pesado, peor integración Next.js), Selenium (legado).
2. **Suite smoke corta (4 archivos).** Flujos críticos, <2 min en CI. *Descartado:* cubrir todas las pantallas (frágil y caro de mantener).
3. **CI en un job separado.** Un fallo de E2E no esconde el lint/typecheck. *Descartado:* meterlo en el job `ci` (doblaría la duración de un solo job).

**Del implementador:**

4. **Solo Chromium.** Es lo que usan ~65% de los usuarios; duplicar navegadores duplica el tiempo de CI sin cobertura nueva real. *Descartado:* matriz de 3 navegadores.
5. **Contra build de producción (`npm run build && npm start`).** Más fiel a lo que ve el usuario y evita el compile-on-demand de `next dev` (flaky). *Descartado:* `next dev` en el `webServer`.
6. **Tests auto-limpiables.** El post `[e2e]` se borra en el mismo test y el like se alterna dos veces: la demo nunca queda ensuciada por el CI. *Descartado:* dejar filas de prueba (un reclutador podría verlas en la demo).
7. **Cuenta familia sembrada en la DB.** Sin ella no se puede probar el flujo central (staff publica → familia ve) porque la RLS exige el vínculo `parent_children`. *Descartado:* omitir el flujo familia (dejaría la mitad del producto sin probar) o simularlo con mocks (no probaría la RLS).

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Los tests escriben en la DB real de la demo | marcador `[e2e]` + borrado en el mismo test; el seed de la cuenta familia es idempotente |
| `webServer` con `next build` alarga el CI | job propio con cache npm; suite <2 min; solo Chromium |
| Flakiness por red o timing | auto-waiting de Playwright (sin `sleep`), timeouts explícitos y localizadores por rol/texto |
| La suite pasa en local y falla en CI | corre siempre contra build de producción y con `E2E_BASE_URL` explícito en el workflow |
| La seed familiar rompe el login demo existente | patrón `on conflict do nothing` + verificación con query antes y después |

## What is **not** en este spec

- Matriz de navegadores, visual regression, coverage de E2E.
- Tests contra el deploy de Vercel.
- Tests de componentes (Testing Library).
- Flujos de invitación/activación y recuperación de contraseña.
- Cambios a la lógica de la app (salvo, si hace falta, clases/roles para mejorar los selectores — evitándolo si es posible).
