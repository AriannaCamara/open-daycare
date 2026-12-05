# SPEC 35 — Título de página en todas las rutas

> **Estado:** Implementado
> **Depende de:** SPEC 34 (SEO on-page + OG image)
> **Fecha:** 2026-12-05
> **Objetivo:** Que las 4 rutas que hoy responden con el título default (`Huellitas · Guardería Sala Soles`) tengan un título propio, y que las otras 12 rutas verifiquen que siguen con el suyo.

## Por qué existe esta spec

SPEC 34 agregó `title.template` + un título por ruta, pero su plan listó 9 rutas concretas y dejó fuera 4: el detalle de niño en cada panel, la vista de foto y la activación de cuenta. Esas 4 responden hoy con el `title.default` del layout raíz, que dice lo mismo que la landing — un usuario con 5 pestañas abiertas no las distingue. Además, al ser un alcance listado a mano, el spec no garantiza que rutas futuras tampoco se queden sin título; este spec cierra ambas cosas.

## Alcance

**In:**

1. **Título en las 4 rutas que faltan** (estático, sin datos):
   - `app/staff/kids/[id]/page.tsx` → `Niño`
   - `app/family/kids/[id]/page.tsx` → `Mi hijo`
   - `app/posts/[id]/photos/[photoId]/page.tsx` → `Foto`
   - `app/activate-account/page.tsx` → `Activar cuenta`
2. **Inventario de las 16 rutas** en el plan de implementación: lista explícita de cada `page.tsx` con su título esperado, para que la verificación no dependa de una lista recordada de memoria.

**No incluye (fuera de esta spec):**

- **Título dinámico con el nombre del niño** ("Mateo · Huellitas") — requiere `generateMetadata` leyendo datos, lo que puede romper el shell estático de PPR (`cacheComponents: true`). Se deja para un spec futuro.
- Cambios a `title.template` o `title.default` del layout raíz (SPEC 34).
- Cualquier cambio de `noindex`, `robots` o `sitemap` (SPEC 34).
- Nuevas rutas o cambios de navegación.
- Structured data (JSON-LD) o cualquier otra cosa de SEO.

## Modelo de datos

Este spec no introduce datos nuevos ni cambia tablas. Solo agrega `export const metadata: Metadata = { title: "..." }` a cuatro `page.tsx`, con el mismo patrón que ya usan las otras 12 rutas desde SPEC 34.

## Plan de implementación

1. **Inventario**: escribir en el commit/PR la lista de las 16 rutas `app/**/page.tsx` con su título esperado:

   | Ruta | Título esperado | Hoy |
   | --- | --- | --- |
   | `/` | `Huellitas · Guardería Sala Soles` (absolute) | ✅ |
   | `/login` | `Iniciar sesión` | ✅ |
   | `/reset-password` | `Recuperar contraseña` | ✅ |
   | `/activate-account` | `Activar cuenta` | ❌ falta |
   | `/staff` | `Feed` | ✅ |
   | `/staff/kids` | `Niños` | ✅ |
   | `/staff/kids/[id]` | `Niño` | ❌ falta |
   | `/staff/announcements` | `Avisos` | ✅ |
   | `/family` | `Feed` | ✅ |
   | `/family/kids` | `Mis hijos` | ✅ |
   | `/family/kids/[id]` | `Mi hijo` | ❌ falta |
   | `/family/daycare` | `La guardería` | ✅ |
   | `/family/daily-summary` | `Resumen del día` | ✅ |
   | `/account` | `Mi cuenta` | ✅ |
   | `/posts/[id]` | `Publicación` | ✅ |
   | `/posts/[id]/photos/[photoId]` | `Foto` | ❌ falta |

2. **Metadata en las 4 rutas**: en cada una de las 4 `page.tsx`, agregar `import type { Metadata } from "next"` y `export const metadata: Metadata = { title: "..." }` con el texto de la tabla. Mismo patrón que SPEC 34: sin la marca, la plantilla del layout la agrega. → `npx tsc --noEmit` pasa.
3. **Verificación en dev**: con sesión (botón "Ver demo"), abrir las 4 rutas con Playwright y comprobar `<title>` + `<meta name="robots" content="noindex">`. → Cada ruta responde con su título.
4. **Verificación de no regresión**: recorrer las 12 rutas restantes de la tabla y confirmar que su título no cambió. → Las 16 cumplen la tabla.
5. **Tooling**: `npm run lint`, `npx tsc --noEmit`, `npm run build`; capturas en `.playwright-mcp/`.

## Criterios de aceptación

- [x] `/staff/kids/<id>` responde `<title>Niño · Huellitas</title>`.
- [x] `/family/kids/<id>` responde `<title>Mi hijo · Huellitas</title>`.
- [x] `/posts/<id>/photos/<photoId>` responde `<title>Foto · Huellitas</title>`.
- [x] `/activate-account` responde `<title>Activar cuenta · Huellitas</title>`.
- [x] La marca "Huellitas" aparece exactamente una vez en el `<title>` de cada una (la agrega el template).
- [x] Las 12 rutas con título propio desde SPEC 34 siguen respondiendo su título sin cambios.
- [x] Las 3 rutas de detalle siguen con `<meta name="robots" content="noindex">` (heredado, sin regresiones).
- [x] `npm run lint` y `npx tsc --noEmit` sin errores; `npm run build` compila; capturas en `.playwright-mcp/`.

## Decisiones tomadas y descartadas

**Del usuario:**

1. **Título estático, no dinámico con el nombre**: se eligió (a) por seguridad con PPR; el dinámico ("Mateo · Huellitas") queda para un spec futuro.
2. **Inventario de todas las rutas, no solo las que faltan**: cubrir las 16 evita que el listado a mano de SPEC 34 vuelva a dejar una fuera.
3. **`noindex` solo se verifica, no se toca**: ya viene de los layouts de SPEC 34; queda el criterio para que nadie lo rompa.

**Del implementador:**

4. **`/activate-account` incluida**: el inventario la destapó como cuarta ruta sin título, fuera de la lista original de 3.
5. **Sin `generateMetadata` en este spec**: cualquier metadata que lea datos obliga a manejar el estado dinámico de PPR; se evita deliberadamente.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Agregar metadata a `activate-account` rompe su flujo | La metadata es declarativa y no toca el `Suspense`/`connection()` existente; el criterio de build y la prueba manual del flujo lo cubren. |
| El título default se confunde con el de la landing en las 4 rutas | Es justamente lo que este spec corrige; el criterio de las 16 rutas lo verifica. |

## What is **not** in this spec

- Título dinámico con el nombre del niño o de la foto (spec futuro).
- Cambios de `noindex`, `robots.txt`, `sitemap.xml` u OG image.
- Cambios de diseño, copy de pantalla o esquema visual.
- Nuevas rutas o cambios de navegación.
- Structured data (JSON-LD) o audit de Lighthouse.
