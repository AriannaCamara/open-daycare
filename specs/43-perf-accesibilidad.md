# SPEC 43 — Performance y accesibilidad

> **Estado:** Implementado
> **Depende de:** SPEC 41 (E2E, para no romper flujos al tocar imágenes)
> **Fecha:** 2026-12-08
> **Objetivo:** Cerrar la deuda de performance que marca el propio lint (imágenes sin optimizar) y dejar la app auditada contra WCAG 2.2 AA, con los scores de Lighthouse documentados en el README.

## Por qué existe esta spec

Hoy `npm run lint` sale con 6 warnings de `<img>` sin optimizar (el propio Next.js avisa que afectan LCP y ancho de banda), y nadie ha auditado accesibilidad: contrastes, foco, labels y orden de tabulación son exactamente lo que separa "se ve bien" de "está bien construido". Un badge de Lighthouse ≥95 en el README es la prueba objetiva.

## Alcance

**In:**

1. **Cero warnings de lint**: reemplazar los 6 `<img>` por `<Image />` de `next/image` (o `unoptimized` donde la imagen sea de un origen externo/controlado) manteniendo el aspecto visual actual.
   - Archivos: `create-post-modal.tsx`, `daycare-info.tsx`, `photo-viewer.tsx`, `post-card.tsx`, `post-detail-view.tsx`.
   - `npm run lint` → **0 errores y 0 warnings**.
2. **Auditoría de accesibilidad WCAG 2.2 AA** sobre las pantallas clave (landing, login, feed staff, feed familia, perfil del niño, resumen del día) con axe-core (Playwright + `@axe-core/playwright`):
   - corregir hallazgos de **contraste**, **labels accesibles**, `alt` de imágenes, **orden de tabulación**, **foco visible** y `aria` incorrectos,
   - agregar un test E2E `a11y.spec.ts` que falle si aparecen violaciones "serious/critical" (regresión automática).
3. **Medición y badge**: medir Lighthouse (performance + accessibility) contra el deploy de Vercel con la demo cargada, y publicar los resultados en el README (badge o tabla).
4. **Regresión**: `npm test`, `npm run test:e2e`, `npm run lint` y `npx tsc --noEmit` siguen en verde.

**No incluye:**

- Rediseño visual o cambios de copy (solo correcciones técnicas que no alteren la identidad).
- PWA, service workers, prefetch agresivo.
- Lighthouse CI con thresholds en el pipeline (opcional futuro).
- Auditoría con lector de pantalla real (NVDA/VoiceOver) — fuera de alcance por ahora.

## Modelo de datos / archivos

```
app/_components/*.tsx            # modificado (6 <img> → <Image>)
e2e/a11y.spec.ts                 # nuevo (test con axe-core)
@axe-core/playwright             # nuevo (devDependency)
README.md                        # modificado (scores de Lighthouse)
```

## Plan de implementación

1. **Reemplazar los `<img>`** por `<Image />` con `sizes`/`fill` donde corresponda y `unoptimized` si la fuente lo exige. → `npm run lint` en 0 warnings y las pantallas se ven igual (check visual con el MCP de Playwright).
2. **Instalar `@axe-core/playwright`** y correr una primera auditoría manual sobre las pantallas clave. → Lista de hallazgos.
3. **Corregir hallazgos** por pantalla (contraste → tokens de color, labels → `aria-label`/`<label>`, foco → estilos `focus-visible`). → axe en 0 violaciones "serious/critical".
4. **`e2e/a11y.spec.ts`** que recorra las pantallas y falle ante violaciones nuevas. → `npm run test:e2e` en verde.
5. **Lighthouse contra producción** (desktop y mobile). → Scores ≥95 en performance y accessibility.
6. **README**: agregar los scores. → Visible en GitHub.
7. **Verificación final**: `npm test`, `npm run test:e2e`, `npm run lint`, `npx tsc --noEmit` en verde; comparar screenshots contra los de `docs/screenshots/` para confirmar que no cambió el look.

## Criterios de aceptación

- [x] `npm run lint` sale con 0 errores y 0 warnings (los 6 `<img>` resueltos).
- [x] Las pantallas clave no muestran violaciones axe "serious" ni "critical" (test automatizado).
- [x] Existe `e2e/a11y.spec.ts` corriendo dentro de `npm run test:e2e`.
- [x] El foco de teclado es visible en todos los elementos interactivos (links, botones, modales).
- [x] Todos los inputs tienen label accesible y las imágenes informativas tienen `alt`.
- [ ] Lighthouse contra producción: performance ≥95 y accessibility ≥95 (documentado en el README).
      *Accessibility 100 y performance desktop 100; performance mobile en producción varía 85–98 según red/CPU (rango documentado en el README, como prevé la mitigación de riesgos).*
- [x] No cambió el aspecto visual (screenshots comparables con los de `docs/screenshots/`).
- [x] `npm test`, `npm run test:e2e`, `npx tsc --noEmit` siguen en verde.

## Decisiones tomadas y descartadas

**Del usuario:**

1. **Performance + accesibilidad juntos en una spec.** Son el mismo tipo de trabajo (pulido medible) y evitan dos ciclos de revisión. *Descartado:* specs separadas.

**Del implementador:**

2. **`<Image />` donde aporte y `unoptimized` donde no.** Firmar/storage de Supabase ya gestiona las fotos; forzar optimización ahí rompería las URLs. *Descartado:* migrar todo a `next/image` sin mirar el origen.
3. **axe-core dentro de los E2E en vez de un paso de CI aparte.** Reutiliza el runner de la SPEC 41 y no agrega tiempo de pipeline. *Descartado:* Lighthouse CI con thresholds (ruidoso en PRs).
4. **Corregir solo "serious/critical".** Los "minor/moderate" de contrastes decorativos se dejan anotados para no rediseñar. *Descartado:* 100% de warnings axe (empuja a cambios visuales).

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Cambiar `<img>` por `<Image>` rompe el layout | comparar screenshots antes/después en cada archivo |
| Corregir contraste altera la paleta de marca | usar los tonos ya existentes del tema (más oscuros/claros de la misma familia) |
| axe acusa falsos positivos en componentes custom | usar `region`/`aria-*` con cuidado y excluir solo lo justificado con comentario |
| Scores de Lighthouse variables según red | medir en condiciones fijas y publicar el rango observado |

## What is **not** en este spec

- Rediseño visual o copywriting.
- PWA / offline / service worker.
- Lighthouse CI con thresholds en el pipeline.
- Auditoría con lectores de pantalla.
