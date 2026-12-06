# SPEC 36 — Nombre de guardería configurable en páginas públicas

> **Estado:** Implementado
> **Depende de:** SPEC 22 (rebrand Huellitas, `BRAND_NAME` en `brand.tsx`), SPEC 31 (landing), SPEC 34 (OG image), SPEC 35 (títulos por ruta)
> **Fecha:** 2026-12-05
> **Objetivo:** Que las 4 superficies públicas dejen de tener hardcodeado "Guardería Sala Soles" y muestren un nombre configurable por env var, con fallback "Guardería Huellitas".

## Por qué existe esta spec

SPEC 33 dejó documentado (hallazgo) que la landing, el login y el metadata del layout traen la marca "Guardería Sala Soles" fija en el código: son páginas públicas sin sesión, así que no leen `daycares.name` como los paneles. Si el nombre de la guardería cambia — o el proyecto se presenta con otra marca — hay que tocar 7 literals repartidos en 4 archivos. Esta spec centraliza el valor en una única constante configurable.

## Alcance

**In:**

1. **Fuente única**: `DAYCARE_NAME` en `app/_components/brand.tsx`, leyendo `process.env.NEXT_PUBLIC_DAYCARE_NAME` con fallback `"Guardería Huellitas"`.
2. **Reemplazo de los 7 literals** en las 4 superficies:
   - `app/layout.tsx` → `title.default` y `description`
   - `app/page.tsx` → título absolute, pill del hero, footer
   - `app/_components/login-form.tsx` → pill
   - `app/opengraph-image.tsx` → `alt` y texto de la imagen
3. **Documentación de la variable** en `.env.local.example`.

**No incluye (fuera de esta spec):**

- **Leer `daycares.name` de la BD** en páginas públicas: exigiría una policy pública para el rol `anon` y lidiar con `cacheComponents` en el prerender estático (mayor riesgo, ver decisión 1).
- **Las páginas autenticadas** (paneles staff/family): ya leen `daycares.name` por sesión desde SPEC 33 (`fetchDaycareDisplayName`), con "Guardería Demo" vs "Guardería Sala Soles" según el tenant.
- **Copy genérico "la guardería"** en textos de UI (ej. "Cuando la guardería te vincule con tu hijo") — no es nombre propio.
- **README** (decisión 2: solo código).
- **Cambios a la SPEC 35** — el cruce queda anotado en Riesgos (decisión 4).
- **Rebrand del producto** (`BRAND_NAME` = "Huellitas") — ya cerrado en SPEC 22.

## Modelo de datos

Este spec no introduce datos nuevos ni cambia tablas. Es una variable de entorno pública (`NEXT_PUBLIC_DAYCARE_NAME`) que Next inyecta en tiempo de build, expuesta como la constante `DAYCARE_NAME`.

## Plan de implementación

1. **Constante + documentación**: agregar en `app/_components/brand.tsx`:

   ```ts
   export const DAYCARE_NAME =
     process.env.NEXT_PUBLIC_DAYCARE_NAME ?? "Guardería Huellitas";
   ```

   y documentar `NEXT_PUBLIC_DAYCARE_NAME` (con nota del fallback) en `.env.local.example`. → `npx tsc --noEmit` pasa.
2. **`app/layout.tsx`**: `title.default = \`${BRAND_NAME} · ${DAYCARE_NAME}\`` y `description: DAYCARE_NAME`. → `npm run build` y `/` sigue siendo ○ (estático).
3. **`app/page.tsx`**: título absolute `${BRAND_NAME} · ${DAYCARE_NAME}`, pill del hero `🌿 ${DAYCARE_NAME}`, footer `© 2026 ${BRAND_NAME} · ${DAYCARE_NAME}`.
4. **`app/_components/login-form.tsx`**: pill `🌿 ${DAYCARE_NAME}`.
5. **`app/opengraph-image.tsx`**: `alt = \`${BRAND_NAME} · ${DAYCARE_NAME}\``; el texto de la imagen usa el nombre sin el prefijo "Guardería " (mismo patrón que `daycareShortName` de `app/_data/daycare.ts`), para no repetir la palabra.
6. **Verificación**: `grep -i "sala soles"` en los 4 archivos → 0 hits; sin env var las 4 superficies muestran "Guardería Huellitas"; con `NEXT_PUBLIC_DAYCARE_NAME="Guardería Sala Soles"` en `.env.local` (y dev server reiniciado, `NEXT_PUBLIC_*` se inyecta al arrancar) muestran ese valor; `npm run lint`, `npx tsc --noEmit`, `npm run build`; Playwright en `/`, `/login` y la OG + capturas en `.playwright-mcp/`.

## Criterios de aceptación

- [ ] Sin `NEXT_PUBLIC_DAYCARE_NAME` definida, landing (pill + footer), login (pill), `title.default`, título de `/` y OG muestran "Guardería Huellitas".
- [ ] Con `NEXT_PUBLIC_DAYCARE_NAME="Guardería Sala Soles"`, las mismas superficies muestran "Guardería Sala Soles" (el valor actual de producción) sin reescribir código.
- [ ] `grep -i "sala soles"` sobre `app/layout.tsx`, `app/page.tsx`, `app/_components/login-form.tsx` y `app/opengraph-image.tsx` no encuentra literals.
- [ ] El nombre vive en un único lugar (`DAYCARE_NAME` en `brand.tsx`); ningún archivo repite el string.
- [ ] `.env.local.example` documenta `NEXT_PUBLIC_DAYCARE_NAME` con su fallback.
- [ ] `npm run lint` y `npx tsc --noEmit` sin errores; `npm run build` compila y `/` sigue siendo ○ (estático).
- [ ] Capturas de landing, login y OG en `.playwright-mcp/`.

## Decisiones tomadas y descartadas

**Del usuario:**

1. **Env var, no BD ni constante**: elegido por mantener el prerender estático intacto y no tocar RLS; mismo criterio "configuración de plataforma, no de código" de SPEC 32. *Descartado:* leer la BD (policy pública para `anon` + riesgo con `cacheComponents` en páginas estáticas) y constante fija en `brand.tsx` (cambia solo con commit + deploy).
2. **Solo las 4 superficies de código**: README y copy genérico quedan fuera.
3. **Fallback "Guardería Huellitas"**: sin configuración, la marca pública pasa a ser "Guardería Huellitas" (hoy muestra "Guardería Sala Soles"). *Descartado:* mantener "Sala Soles" como fallback.
4. **SPEC 35 intacta**: su criterio se verificó con el valor anterior; el cruce queda documentado en Riesgos en vez de editar la spec vieja.

**Del implementador:**

5. **`DAYCARE_NAME` en `brand.tsx`**: sigue el patrón de `BRAND_NAME` (SPEC 22) — constante de marca centralizada, sin módulo nuevo.
6. **Short form para el texto del OG**: la imagen ya muestra "Guardería · Sala Soles" sin repetir la palabra; se conserva el patrón de strip sobre el nombre configurado.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Con el fallback activo el título queda "Huellitas · Guardería Huellitas" (redundancia) | Aceptado explícitamente por el usuario al elegir el fallback (decisión 3); en producción se define la env var y el título vuelve a "Huellitas · \<nombre real\>". |
| La SPEC 35 verificó `/` → `Huellitas · Guardería Sala Soles` | Con la env var seteada al valor actual el criterio sigue pasando; sin ella el título es "Huellitas · Guardería Huellitas". El cruce queda anotado acá; SPEC 35 no se edita (decisión 4). |
| Cambiar la env var en Vercel no se refleja hasta redeployar | `NEXT_PUBLIC_*` se inyecta en build — comportamiento esperado, mismo caso que la configuración de SPEC 32. |

## What is **not** in this spec

- Lectura de `daycares.name` en páginas públicas (BD + policy para `anon`).
- Cambios en paneles autenticados, `fetchDaycareDisplayName` o `daycareShortName`.
- README, copy genérico ni nuevos textos de marca.
- Título dinámico con datos de la sesión o del niño (SPEC 35 lo pospuso a su propio spec futuro).
- Rebrand de `BRAND_NAME` ("Huellitas") — SPEC 22.
