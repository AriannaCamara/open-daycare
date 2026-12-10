# SPEC 39 — CI con GitHub Actions

> **Estado:** Implementado
> **Depende de:** SPEC 38 (README de portafolio)
> **Fecha:** 2026-12-07
> **Objetivo:** Agregar un pipeline de CI con GitHub Actions que corra lint, typecheck y build en cada push a `master` y en cada pull request, y mostrar su estado como badge en el README.

## Por qué existe esta spec

Hoy la revisión de calidad es manual: alguien corre `npm run lint` y `npx tsc --noEmit` a mano antes de mergear, y es fácil olvidarse. No hay ninguna automatización que verifique el código en GitHub (el único workflow existente, `.github/workflows/opencode.yml`, es el botón `/oc` de OpenCode, no un CI). Para el portafolio, un badge de "build passing" es la primera señal técnica que ve un reclutador al abrir el repo.

## Alcance

**In:**

1. **`.github/workflows/ci.yml`**, con un job único que en cada push a `master` y en cada pull request corra, en este orden: `npm ci` → `npm run lint` → `npx tsc --noEmit` → `npm run build`.
2. **Badge de CI en el README**, arriba, junto a los badges existentes (deploy, stack, licencia), apuntando a la página de acciones del workflow.
3. **Node 20 LTS** en el pipeline, con cache de `node_modules`/npm para que los runs sean rápidos.

**No incluye (fuera de esta spec):**

- **Tests** — no hay test runner configurado; va en la spec 40.
- **Rama protegida / branch protection** — requiere tocar la config del repo en GitHub y cambiaría el flujo de merge actual (hoy se puede mergear directo a `master`). Se deja como futuro.
- **Deploy a Vercel condicionado al CI** — Vercel ya despliega solo con cada push a `master`; no se toca.
- **Cobertura de código, lint de commits, releases automáticos** — no aplican todavía.
- **El workflow `/oc` existente** — `.github/workflows/opencode.yml` se queda como está.

## Modelo de datos

Este spec no introduce datos nuevos ni cambia tablas ni lógica de la app. Son archivos de configuración del repo:

```
.github/workflows/ci.yml   # nuevo (el pipeline)
README.md                  # modificado (badge de CI arriba)
```

## Plan de implementación

1. **`.github/workflows/ci.yml`**: crear el workflow con `on: push: branches: [master]` y `on: pull_request`, un job sobre `ubuntu-latest` con checkout, setup-node (Node 20 + cache npm), y los pasos `npm ci`, `npm run lint`, `npx tsc --noEmit`, `npm run build`. → El YAML es válido y los comandos son los mismos que hoy corren en local.
2. **Badge en el README**: agregar el badge de CI en la fila de badges, apuntando a `https://github.com/AriannaCamara/open-daycare/actions/workflows/ci.yml/badge.svg?branch=master`. → El README renderiza con el badge nuevo sin romper la fila existente.
3. **Prueba en un PR**: abrir un PR con este cambio y comprobar que el workflow aparece en la pestaña Actions y termina en verde. → El check ✓ aparece en el PR.
4. **Verificación final**: comprobar que el YAML pasa el validador de GitHub (el PR lo hace automáticamente), que el badge apunta a una URL existente, y que `npm run lint` y `npx tsc --noEmit` siguen en verde.

## Criterios de aceptación

- [x] Existe `.github/workflows/ci.yml` con `on.push.branches: [master]` y `on.pull_request`.
- [x] El workflow corre en este orden: `npm ci`, `npm run lint`, `npx tsc --noEmit`, `npm run build`.
- [x] El workflow usa Node 20 y cache de npm (`actions/setup-node` con `cache: npm`).
- [x] El README muestra el badge de CI en la fila de badges, apuntando a la URL de actions del workflow en `master`.
- [x] El badge del README corresponde a un workflow que existe en el repo (no da 404).
- [ ] Un PR con este cambio muestra el check del workflow en verde.
- [x] No se modificó `.github/workflows/opencode.yml`.
- [x] No se modificó ningún archivo de código de la app (`app/`, `components/`, `utils/`) ni specs anteriores.
- [x] `npm run lint` y `npx tsc --noEmit` siguen en verde.

## Decisiones tomadas y descartadas

**Del usuario:**

1. **Correr lint + typecheck + build.** Son los tres checks que ya se corren a mano y hoy están en verde. *Descartado:* agregar tests (aún no hay runner, spec 40) y coverage (sin tests no aplica).
2. **Despertar el CI en push a `master` y en PR.** El PR muestra ✓/✗ antes del merge; el push a master confirma que la rama principal sigue sana. *Descartado:* solo en PRs (no verificaría direct pushes a master) y solo en pushes (no vería los PRs).
3. **Badge de CI en el README.** Es la señal de calidad inmediata para el portafolio. *Descartado:* sin badge (el CI existiría invisible para quien abre el repo).
4. **No incluir branch protection.** Exigir el CI para mergear cambiaría el flujo de trabajo actual (merges directos a `master`) y requiere config manual en GitHub. *Descartado:* incluirlo acá (queda como futuro si se quiere endurecer).
5. **Node 20 LTS.** Es el mínimo soportado por el proyecto (`>=20`) y la versión LTS estable. *Descartado:* Node 24 (la versión local de desarrollo, pero no hace falta para validar).

**Del implementador:**

6. **Un solo job, cuatro pasos secuenciales.** Si lint falla no tiene sentido correr build; en un job único el primer fallo detiene el resto y el log queda claro. *Descartado:* jobs paralelos (más rápido, pero gasta minutos de Actions y complica el YAML sin beneficio real en un repo de este tamaño).

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| El build en CI necesita las env vars de Supabase | El build de Next no las lee en tiempo de build salvo que las use un server component en build time; si falla, agregar las `NEXT_PUBLIC_*` como secrets de Actions (son públicas) |
| `npm ci` rompe si `package-lock.json` desincroniza | Es exactamente lo que el CI debe detectar; el fix es regenerar el lock en local |
| Cache de npm viejo causa runs raros | `actions/setup-node` con `cache: npm` usa el hash del lock como clave; cambia solo cuando cambia el lock |

## What is **not** in this spec

- Tests (spec 40).
- Branch protection / merges condicionados al CI.
- Deploy a Vercel condicionado al CI (Vercel ya despliega en cada push a `master`).
- Lint de commits, coverage, releases automáticos.
- Cambios al workflow `/oc` existente.
