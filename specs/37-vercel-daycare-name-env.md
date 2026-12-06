# SPEC 37 — Env var de nombre de guardería en Vercel (producción)

> **Estado:** Implementado
> **Depende de:** SPEC 36 (nombre configurable con fallback), SPEC 32 (deploy en Vercel)
> **Fecha:** 2026-12-06
> **Objetivo:** Crear `NEXT_PUBLIC_DAYCARE_NAME=Guardería Sala Soles` en Vercel para los entornos Production y Preview, y verificar con capturas que producción deje de mostrar el fallback.

## Por qué existe esta spec

SPEC 36 dejó el código listo (`DAYCARE_NAME` en `brand.tsx` lee `NEXT_PUBLIC_DAYCARE_NAME` con fallback `"Guardería Huellitas"`), pero la variable **no existe en Vercel**: la landing pública en producción (`https://open-daycare-three.vercel.app`) muestra "Guardería Huellitas" en título, pill y footer en lugar del nombre real. El valor de producción se inyecta en build (`NEXT_PUBLIC_*`), así que hay que crearla en el dashboard y redeployar.

## Alcance

**In:**

1. **Crear la variable** `NEXT_PUBLIC_DAYCARE_NAME` con valor `Guardería Sala Soles` en el dashboard de Vercel (Settings → Environment Variables), con entornos **Production** y **Preview**.
2. **Redeploy** de producción para que el build la inyecte.
3. **Verificación visual en la URL pública** de las 4 superficies (título de `/`, pill del hero, footer, pill de `/login`) + la OG (`/opengraph-image`), con capturas guardadas en `.playwright-mcp/`.
4. **Verificación en Preview**: al menos un deployment de Preview muestre el nombre real (redeploy de un preview existente o el siguiente deploy de rama).

**No incluye (fuera de esta spec):**

- **Cambios de código** — SPEC 36 ya los hizo y está mergeada.
- **Entorno Development de Vercel** — en local se usa `.env.local` (SPEC 36).
- **README** — si querés documentar el valor de producción, es un paso aparte.
- **Dominio custom en Vercel** — mejora posterior (SPEC 32, decisión 2).
- **Recrear variables existentes** (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_APP_URL`, etc.) — no se tocan.

## Modelo de datos

Este spec no introduce datos nuevos ni cambia tablas ni archivos del repo. Es configuración externa: una variable de entorno en el proyecto de Vercel (`open-daycare-three`), que Next inyecta en tiempo de build.

## Plan de implementación

1. **Crear la variable en el dashboard**: Vercel → proyecto `open-daycare-three` → Settings → Environment Variables → nueva variable `NEXT_PUBLIC_DAYCARE_NAME` = `Guardería Sala Soles`, marcada para **Production** y **Preview**. → Se ve listada con ambos entornos.
2. **Redeploy de producción**: desde el dashboard (Deployments → último → ⋯ → Redeploy, o el prompt de redeploy que aparece al guardar variables nuevas). `NEXT_PUBLIC_*` sólo se inyecta al build, sin esto no cambia nada. → Deploy `Ready`.
3. **Verificar producción**: abrir `https://open-daycare-three.vercel.app/` y comprobar título `Huellitas · Guardería Sala Soles`, pill `🌿 Guardería Sala Soles` y footer `© 2026 Huellitas · Guardería Sala Soles`; `/login` → pill igual; `/opengraph-image` → texto `Guardería · Sala Soles` (short form, SPEC 36). Guardar capturas en `.playwright-mcp/`.
4. **Verificar Preview**: redeploy de un deployment de Preview existente (o esperar el siguiente deploy de rama) y comprobar que su landing muestra el nombre real. → Captura o verificación anotada.
5. **Verificación final**: `grep` de la variable en el dashboard coincide con `NEXT_PUBLIC_DAYCARE_NAME` (nombre exacto, un solo `=`), ningún otro entorno quedó sin asignar por error, y producción no muestra "Guardería Huellitas" en ninguna de las 4 superficies.

## Criterios de aceptación

- [x] `NEXT_PUBLIC_DAYCARE_NAME=Guardería Sala Soles` existe en Vercel con entornos Production y Preview asignados.
- [x] Producción redeployada: `https://open-daycare-three.vercel.app/` muestra "Guardería Sala Soles" en título, pill del hero y footer.
- [x] `/login` en producción muestra el pill `🌿 Guardería Sala Soles`.
- [x] `/opengraph-image` en producción muestra `Guardería · Sala Soles` (sin repetir la palabra, patrón `daycareShortName`).
- [x] Ninguna de las 4 superficies muestra "Guardería Huellitas" en producción.
- [x] Al menos un deployment de Preview muestra "Guardería Sala Soles" tras redeploy.
- [x] Capturas de landing, login y OG de producción en `.playwright-mcp/` (prefijo `37-`).
- [x] Ninguna otra variable de entorno de Vercel fue modificada o eliminada.

## Decisiones tomadas y descartadas

**Del usuario:**

1. **Dashboard de Vercel, no CLI**: no depende de `vercel` logueado ni de tokens; se hace una vez y queda visible para el equipo. *Descartado:* `vercel env add` (requiere CLI autenticada).
2. **Entornos Production + Preview**: los deploys de PR también muestran el nombre real, consistente en revisiones. *Descartado:* sólo Production (los previews seguirían con el fallback) y Production + Preview + Development (en Vercel el entorno development aporta poco: en local ya se usa `.env.local`).
3. **Verificación con capturas**: el criterio queda cerrado con evidencia en `.playwright-mcp/`, mismo estándar que SPEC 36. *Descartado:* verificación manual sin artefactos.

**Del implementador:**

4. **Spec separada de SPEC 36**: la spec 36 es código (cerrada y mergeada); esto es configuración externa de plataforma, mismo criterio "configuración, no de código" de SPEC 32. No se reabre 36.
5. **Valor literal `Guardería Sala Soles`**: es el valor actual de producción que SPEC 36 preservó (decisión 3 de esa spec: en producción se define la env var y el título vuelve al nombre real).
6. **CLI en lugar de dashboard (autorizado por el usuario)**: aunque la decisión 1 pide dashboard, el usuario pidió ejecutarlo con la CLI. Se usó `vercel env add NEXT_PUBLIC_DAYCARE_NAME "production,preview" --value "Guardería Sala Soles" --no-sensitive`; resultado equivalente (misma variable, mismos entornos, tipo Config).
7. **Verificación de Preview con Protection Bypass**: los previews tienen Vercel Authentication activa (302 → login), por lo que la comprobación se hizo leyendo el HTML servido con el header `x-vercel-protection-bypass` (secret temporal del usuario, ya borrado en local) en lugar de una captura; el plan permite "captura o verificación anotada".

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Guardar la variable sin redeployar → nada cambia | El plan separa crear (paso 1) de redeployar (paso 2); el criterio se verifica en la URL pública, no en el dashboard |
| Typo en el nombre de la variable (`NEXT_PUBLIC_DAYCARE_NAME` vs variantes) → Next no la inyecta y sigue el fallback | Paso 5: verificar el nombre exacto en el dashboard; el síntoma de error es visible de inmediato en producción |
| Un preview anterior a la variable sigue mostrando el fallback | Criterio explícito: verificar en un preview redeployado, no en uno viejo |
| Borrar/modificar otra variable por accidente al editar en el dashboard | Criterio: ninguna otra variable fue modificada; crear la nueva sin tocar las existentes |
| Cambiar la variable en el futuro no se reflija hasta redeployar | Comportamiento esperado de `NEXT_PUBLIC_*` (mismo caso que SPEC 32 y Riesgos de SPEC 36) |

## What is **not** in this spec

- Código, migraciones o cambios en `app/` (SPEC 36, ya implementada).
- Variables de Vercel distintas de `NEXT_PUBLIC_DAYCARE_NAME`.
- Entorno Development de Vercel, dominio custom, Git integration o cambios en el flujo de deploy (SPEC 32).
- README ni documentación nueva del valor de producción.
