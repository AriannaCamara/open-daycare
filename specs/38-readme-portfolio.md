# SPEC 38 — README de portafolio

> **Estado:** Implementado
> **Depende de:** SPEC 31 (landing page), SPEC 33 (demo mode), SPEC 34 (SEO/OG)
> **Fecha:** 2026-12-06
> **Objetivo:** Reescribir `README.md` en inglés como vitrina de portafolio (demo, features por rol, stack, capturas), moviendo la documentación interna a `docs/` y agregando badges y licencia MIT.

## Por qué existe esta spec

El README actual es un documento de setup interno: empieza con requisitos previos, habla de OpenCode, MCP de Supabase y tokens del equipo, y recién en la línea 140 menciona el modo demo. Quien abre `github.com/AriannaCamara/open-daycare` desde el CV no encuentra en los primeros segundos qué hace la app, ni que puede probarla sin registrarse. El proyecto tiene 38 specs implementadas, RLS multi-tenant y deploy en Vercel, pero nada de eso se cuenta en la portada del repo.

## Alcance

**In:**

1. **`README.md` nuevo, en inglés**, con este orden: badges (deploy status, stack, licencia) → demo (enlace a `https://open-daycare-three.vercel.app` + credenciales visibles) → capturas → features separadas por rol (staff / family) → stack técnico → quickstart → enlace a `docs/development.md`.
2. **`docs/development.md`**, con la documentación interna actual del README: Supabase MCP y CLI (login, tokens), variables de entorno, migraciones, estructura de carpetas, comandos útiles y reset del modo demo.
3. **`docs/screenshots/`** con 4 capturas tomadas de producción con Playwright: `landing.png`, `login.png`, `staff-feed.png`, `family-feed.png`.
4. **`LICENSE`** con licencia MIT.

**No incluye (fuera de esta spec):**

- **CI, tests o `not-found`/`error`** — son los ítems 2, 3 y 4 de la hoja de ruta; van en specs propias.
- **Cambios de código de la app** (`app/`, `components/`, `utils/`).
- **Cambios en la landing** para que apunte al README (SPEC 31 queda como está).
- **Dominio custom** — SPEC 32, decisión 2.
- **Regenerar capturas en el futuro** — si la app cambia, se actualizan a mano.

## Modelo de datos

Este spec no introduce datos nuevos ni cambia tablas ni lógica de la app. Son archivos estáticos del repo:

```
README.md                  # reescrito (inglés, vitrina)
docs/development.md        # nuevo (docs internas movidas)
docs/screenshots/*.png     # nuevos (4 capturas de producción)
LICENSE                    # nuevo (MIT)
```

## Plan de implementación

1. **Capturas**: abrir producción con Playwright y guardar en `docs/screenshots/` las 4 imágenes: landing (`/`), login (`/login`), feed staff (`/staff`), feed familia (`/family`). Cada login requiere la sesión demo (`demo@opendaycare.dev`). → Los 4 archivos existen y se ven correctos.
2. **`docs/development.md`**: mover ahí las secciones internas del README actual (Variables de entorno, Supabase MCP y autenticación del equipo, Base de datos/migraciones, Estructura, Comandos útiles, Modo demo — reset y subida de fotos). → El contenido queda completo, sin pérdida.
3. **`README.md`**: reescribirlo en inglés con el orden del alcance. Incluir credenciales demo arriba, tabla de features por rol y las 4 capturas referenciadas desde `docs/screenshots/`. → Renderiza sin imágenes ni enlaces rotos.
4. **`LICENSE`**: MIT, `Copyright (c) 2026 Arianna Cámara`. → Archivo en la raíz.
5. **Verificación final**: comprobar que toda ruta referenciada en `README.md` y `docs/development.md` existe en el repo, y que `npm run lint` y `npx tsc --noEmit` siguen en verde (ningún archivo de código se tocó).

## Criterios de aceptación

- [x] `README.md` está en inglés y empieza con badges y el enlace a `https://open-daycare-three.vercel.app`.
- [x] Las credenciales demo (`demo@opendaycare.dev` / `DemoTest123!`) están visibles en la sección de demo del README.
- [x] `docs/screenshots/` contiene `landing.png`, `login.png`, `staff-feed.png` y `family-feed.png`, tomadas de producción.
- [x] El README muestra esas 4 capturas y todas las rutas de imagen resuelven a un archivo existente.
- [x] El README lista features separadas por rol (staff y family).
- [x] Las secciones internas (Supabase MCP/CLI, tokens, migraciones, estructura, reset del demo) viven en `docs/development.md` y el README enlaza a ese archivo.
- [x] Existe `LICENSE` con MIT y `Copyright (c) 2026 Arianna Cámara`.
- [x] Ningún enlace roto en `README.md` ni en `docs/development.md`.
- [x] No se modificó ningún archivo de código (`app/`, `components/`, `utils/`) ni specs anteriores.
- [x] `npm run lint` y `npx tsc --noEmit` siguen en verde.

## Decisiones tomadas y descartadas

**Del usuario:**

1. **Inglés**: estándar en GitHub y legible para reclutadores internacionales. *Descartado:* español (el actual) y bilingüe (duplica el mantenimiento).
2. **Capturas tomadas por el implementador desde producción con Playwright**: salen de la app real, sin preparar nada. *Descartado:* imágenes aportadas por el usuario y GIF screencast.
3. **Docs internas a `docs/development.md`**: el README queda corto y enfocado; la info útil no se pierde. *Descartado:* todo junto en el README y eliminarlas.
4. **Credenciales demo visibles arriba**: cualquier visitante prueba la app sin registrarse — es el mayor gancho del portafolio. *Descartado:* ocultarlas o moverlas a `docs/`.
5. **Badges + licencia MIT**: los badges comunican stack de un vistazo; sin licencia el repo no puede ser forked legalmente. *Descartado:* solo badges, ninguno de los dos.

**Del implementador:**

6. **Capturas en `docs/screenshots/`, no en `public/`**: `public/` se sirve con el build de Next y subiría el peso del deploy; en `docs/` solo viven en el repo de GitHub.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Credenciales demo públicas permiten ensuciar los datos | Ya es el caso hoy (SPEC 33): cuenta sandbox, solo escrituras demo y `scripts/reset-demo.sql` para restaurar |
| Las capturas se desactualizan con cambios de UI | Son archivos fijos; regenerarlos es repetir el paso 1 |
| README con rutas rotas si se mueven las imágenes | Criterio explícito de verificación de rutas en el paso 5 |
| Perder al mover las secciones internas a `docs/` | Paso 2 exige contenido completo antes de reescribir el README |

## What is **not** in this spec

- CI con GitHub Actions, tests y páginas `not-found`/`error` (specs separadas).
- Cualquier cambio de código en `app/`, `components/` o `utils/`.
- Cambios en la landing, la demo o el modo demo (SPEC 31 y SPEC 33).
- Dominio custom en Vercel (SPEC 32, decisión 2).
- Traducción del README a otros idiomas.
