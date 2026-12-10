# SPEC 40 — Tests unitarios con Vitest

> **Estado:** Implementado
> **Depende de:** SPEC 39 (CI con GitHub Actions)
> **Fecha:** 2026-12-07
> **Objetivo:** Instalar Vitest como test runner y cubrir con tests unitarios la lógica pura del proyecto (fechas, roles, profanity, mapeo de niños), integrando `npm test` al pipeline de CI.

## Por qué existe esta spec

El proyecto tiene 39 specs implementadas y cero tests: la única red de seguridad es `lint` + `tsc`, que detectan errores de tipos pero no errores de lógica. Funciones como `calculateAge`, `formatSleepMinutes` o `containsProfanity` son exactamente el tipo de lógica que se rompe sin aviso y que hoy solo se verifica a mano. La spec 39 dejó los tests explícitamente fuera ("va en la spec 40"); esta spec los trae.

## Alcance

**In:**

1. **Vitest como devDependency**, con `vitest.config.ts` (entorno `node`, resolución TS sin config extra) y el script `test` en `package.json` (`vitest run`).
2. **Tests unitarios** en `__tests__/` junto a cada módulo, cubriendo las funciones puras:
   - `utils/profanity.ts` — `containsProfanity` (texto limpio, con palabra, parcial, case-insensitive).
   - `app/_data/child-mapper.ts` — `calculateAge`, `formatBirthDate`, `formatNoteDate`.
   - `app/_data/daily-summary.ts` — `formatSleepMinutes`, `todayUtcDate`.
   - `app/_data/session.ts` — `isStaffRole`, `roleLabel`, `initialFromName`.
   - `app/_data/feed.ts` — `buildSubtitle`, `formatTodayLabel`.
   - `app/_data/announcements.ts` — `formatRelativeTime`.
   - `app/_data/posts.ts` — `formatPostTime`.
   - `app/_data/daycare.ts` — `daycareShortName`.
3. **Paso de tests en el CI**: agregar `npm test` a `.github/workflows/ci.yml`, después del typecheck y antes del build.

**No incluye (fuera de esta spec):**

- **Testing Library / tests de componentes** — requiere entorno jsdom y render; va en una spec propia si se quiere.
- **E2E con Playwright** — otra spec.
- **Coverage / reportes de cobertura** — sin meta definida todavía.
- **Tests de integración contra Supabase** — necesitarían un stack de test o mocks de red; fuera de alcance.
- **Tests de server actions y proxy** — dependen de cookies/request de Next; se dejan para después.

## Modelo de datos

Este spec no introduce datos nuevos ni cambia tablas ni lógica de la app. Son archivos de configuración y tests:

```
vitest.config.ts              # nuevo (config del runner)
package.json                  # modificado (devDep vitest + script "test")
__tests__/ o tests junto      # nuevos (archivos *.test.ts)
  a cada módulo
.github/workflows/ci.yml      # modificado (paso "npm test")
```

## Plan de implementación

1. **Instalar Vitest**: `npm install -D vitest` y crear `vitest.config.ts` con entorno `node` y alias `@/*`. → `npx vitest run` pasa con "No test files found" (runner funcional).
2. **Script en `package.json`**: agregar `"test": "vitest run"`. → `npm test` corre el runner.
3. **Tests de `utils/profanity.ts` y `app/_data/child-mapper.ts`**: primeros dos archivos de test. → `npm test` en verde con estos casos.
4. **Tests del resto de `app/_data/`** (`daily-summary`, `session`, `feed`, `announcements`, `posts`, `daycare`). → `npm test` en verde con toda la suite.
5. **CI**: agregar el paso `npm test` a `ci.yml` entre typecheck y build. → El YAML sigue válido y el orden es lint → typecheck → test → build.
6. **Verificación final**: `npm test`, `npm run lint` y `npx tsc --noEmit` en verde; confirmar que ningún archivo de la app (`app/`, `components/`, `utils/`) fue modificado salvo `package.json`.

## Criterios de aceptación

- [x] Existe `vitest.config.ts` y `vitest` está en `devDependencies`.
- [x] `npm test` corre `vitest run` y termina en verde.
- [x] `containsProfanity` tiene tests para: texto limpio, texto con palabra prohibida, mayúsculas/mezcla y coincidencia parcial.
- [x] `calculateAge` tiene tests para: fecha pasada reciente, fecha pasada lejana y caso borde de cumpleaños.
- [x] `formatSleepMinutes` tiene tests para 0, minutos < 60 y horas + minutos.
- [x] `isStaffRole` y `roleLabel` tienen tests para `staff`, `parent` y `null`.
- [x] `formatRelativeTime` y `formatPostTime` tienen tests para al menos dos instantes distintos (hace minutos vs hace días).
- [x] Cada archivo de `app/_data/` y `utils/profanity.ts` listado en el alcance tiene al menos un archivo `*.test.ts`.
- [x] `.github/workflows/ci.yml` incluye `npm test` después de `npx tsc --noEmit` y antes de `npm run build`.
- [x] `npm run lint` y `npx tsc --noEmit` siguen en verde (los tests no rompen tipos ni lint).
- [x] No se modificó `.github/workflows/opencode.yml`.
- [x] No se modificó la lógica de la app: solo `package.json`, `vitest.config.ts`, archivos de test y `ci.yml`.

## Decisiones tomadas y descartadas

**Del usuario:**

1. **Vitest como runner.** Rápido, cero config con TypeScript, estándar actual para proyectos nuevos. *Descartado:* Jest (más pesado de configurar con TS/ESM), `node:test` (sin ecosistema ni matchers).
2. **Alcance: unitarios de lógica pura.** Es lo que más valor da sin infraestructura extra. *Descartado:* Testing Library (spec propia), E2E con Playwright (spec propia), todo junto (demasiado para una spec).
3. **`npm test` en el CI.** El check del PR pasa a verificar también tests. *Descartado:* solo en local (el CI no detectaría regresiones).
4. **Áreas a cubrir elegidas por el implementador** entre las funciones puras observadas del repo: fechas/edades, roles de sesión, subtítulos de feed y profanity.

**Del implementador:**

5. **Tests en `__tests__/` junto al módulo o como `*.test.ts` hermano.** Criterio: un archivo por módulo testeado, cerca del código. *Descartado:* carpeta `tests/` global (aleja el test del código que cubre).
6. **Sin cobertura mínima (threshold).** Primero tener tests; fijar un porcentaje obliga a tests de relleno. *Descartado:* threshold del 80% desde el inicio.
7. **Tests puros, sin mocks de Supabase.** Las funciones listadas no tocan red ni BD, así que no hacen falta mocks. *Descartado:* mockear `createClient` (no aporta para esta selección).

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Funciones de fecha dependen de "hoy" y flakean | `formatRelativeTime`/`formatPostTime` se testean con instantes relativos al reloj actual o se usa `vi.useFakeTimers()` |
| `vitest.config.ts` puede chocar con el alias `@/*` de Next | Declarar el alias explícito en el config de Vitest |
| `npm test` en CI alarga el run | Vitest es rápido (< s en esta suite); el paso va antes del build para fallar temprano |
| Tests que requieren jsdom y fallan en entorno node | Todas las funciones seleccionadas son puras; si alguna necesita DOM, se mueve fuera del alcance |

## What is **not** in este spec

- Testing Library / tests de render de componentes.
- E2E con Playwright.
- Cobertura de código con threshold.
- Tests de integración contra Supabase o de server actions.
- Cambios a la lógica de la app.
