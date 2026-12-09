# SPEC 42 — GIF de demo en el README

> **Estado:** Implementado
> **Depende de:** SPEC 41 (cuenta familia demo)
> **Fecha:** 2026-12-08
> **Objetivo:** Agregar al README una sección "Demo en acción" con una grabación corta del flujo central (staff publica un momento → aparece en el feed de la familia), para que el portafolio se entienda sin leer una sola línea de texto.

## Por qué existe esta spec

El README ya tiene badges, screenshots estáticos y tablas de features, pero un proyecto de portafolio se juzga en los primeros 60 segundos: un GIF/clip de 5-8 segundos comunicando el valor del producto ("compartimos el día de cada niño con su familia") vale más que todo el texto. Ningún candidato típicamente lo incluye.

## Alcance

**In:**

1. **Grabación del flujo principal** con Playwright (`context.recordVideo`) o grabación de pantalla, contra un build local con la demo sembrada:
   - login con la cuenta staff demo,
   - crear un post desde el modal (comida o actividad, con texto claro),
   - logout + login con la cuenta familia demo (`familia@opendaycare.dev`, de la SPEC 41),
   - el post recién creado aparece en el feed familiar.
2. **Archivo optimizado en `docs/screenshots/`** (`demo.gif` o `demo.mp4`), **< 3 MB**, 5-8 segundos, sin datos personales reales (solo datos de la demo).
3. **Sección "Demo en acción" en el README**, justo después del bloque de screenshots, con el embed y una frase de contexto.
4. **Reproducibilidad**: documentar en `docs/development.md` el comando/proceso para regenerar el clip.

**No incluye:**

- Videos narrados, edición con música, thumbnails.
- Cambios al diseño de la app.
- Subir el clip a YouTube/Vimeo (solo archivo en el repo).

## Modelo de datos / archivos

```
docs/screenshots/demo.gif (o demo.mp4)   # nuevo (≤3 MB)
scripts/record-demo.mjs                  # nuevo (grabación reproducible con Playwright)
README.md                                # modificado (sección nueva)
docs/development.md                      # modificado (cómo regenerarlo)
```

## Plan de implementación

1. Preparar la captura (build local + seed de la SPEC 41 aplicado). → La demo entra con ambas cuentas.
2. **`scripts/record-demo.mjs`**: script de grabación con Playwright (`context.recordVideo`, ventana limpia 1280x720) que recorre el flujo completo. Es el artefacto reproducible que el paso 4 documenta. → Video crudo obtenido.
3. Recortar a los momentos clave y optimizar a ≤3 MB (GIF con paleta reducida o MP4 H.264). → Archivo <3 MB y <8 s.
4. Agregar la sección al README + nota de regeneración en `docs/development.md`. → Se ve bien en GitHub.
5. Verificación final: `npm run lint` y `npx tsc --noEmit` siguen en verde (el README no afecta).

## Criterios de aceptación

- [x] Existe `docs/screenshots/demo.gif` (o `.mp4`) de 5-8 s y ≤3 MB.
- [x] Existe `scripts/record-demo.mjs` y con un solo comando regenera el clip (grabación reproducible, no manual).
- [x] El clip muestra el flujo completo: publicación staff → visualización en el feed familiar.
- [x] El README tiene la sección "Demo en acción" con el embed y es visible en GitHub.
- [x] `docs/development.md` documenta cómo regenerar el clip (comando de `scripts/record-demo.mjs`).
- [x] No contiene datos personales reales (solo la demo).
- [x] `npm run lint` y `npx tsc --noEmit` siguen en verde.

## Decisiones tomadas y descartadas

**Del usuario:**

1. **Formato animado corto en el README** (GIF/MP4). Es lo que se ve sin hacer clic. *Descartado:* solo screenshots (ya existen), video en YouTube (fuerza a salir del repo).

**Del implementador:**

2. **Límite de 3 MB.** GitHub comprime/estruñe los GIFs grandes y se ven mal; MP4 es mucho más liviano si el GIF no llega. *Descartado:* GIF de alta calidad sin límite (rompe la carga del README).
3. **Grabación con Playwright.** Ya está instalado por la SPEC 41, es reproducible y no necesita herramienta externa. *Descartado:* grabador de pantalla manual (no reproducible).
4. **Título de sección en inglés ("Demo in action").** El README es 100% en inglés; el usuario aprobó el título en inglés para mantener la consistencia (el criterio de aceptación lo cita en español). *Descartado:* "Demo en acción" literal (rompería la coherencia del README).
5. **Grabar en ventana visible (`headless: false`).** En modo headless el screencast de Chromium se congela después de una navegación con streaming (PPR): el video quedaba congelado en el último frame aunque la página sí pintaba. *Descartado:* headless (video inutilizable).

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| El clip queda pesado y GitHub lo comprime mal | tope de 3 MB; si no entra, entregar MP4 |
| Se ven datos sensibles o ruido de escritorio | grabar en ventana limpia, solo con datos demo |
| Queda desactualizado si cambia la UI | documentar el proceso de regeneración en `docs/development.md` |

## What is **not** en este spec

- Edición de video avanzada, narración, música.
- Cambios de diseño o de funcionalidad.
- Publicación fuera del repositorio.
