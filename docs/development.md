# Desarrollo interno

Documentación interna del proyecto (setup, Supabase, migraciones, modo demo y deploy). La vitrina pública está en el [`README.md`](../README.md).

## Requisitos previos

- **Node.js >= 20** (probado con Node 24) y **npm**
- Cuenta en [Supabase](https://supabase.com) con acceso a la organización del proyecto
- **Supabase CLI** (opcional, solo para migraciones/CLI local): `npm install -g supabase`
- [OpenCode](https://opencode.ai) para trabajar con el agente y el MCP de Supabase

## Levantar el proyecto

```bash
# 1. Instalar dependencias
npm install

# 2. Crear el archivo de entorno local
cp .env.local.example .env.local   # o crearlo a mano con las variables de abajo

# 3. Levantar el servidor de desarrollo
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000). La página se actualiza automáticamente al editar `app/page.tsx`.

### Variables de entorno

`.env.local` (gitignored):

| Variable | Descripción |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto Supabase (`https://<project_ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key (antes `anon`) del proyecto |
| `NEXT_PUBLIC_APP_URL` | URL base de la app: `http://localhost:3000` en local y el dominio de producción en Vercel. La usan los links de invitación y el `redirectTo` de recuperación |
| `RESEND_API_KEY` | API key de Resend para envío de emails |

`.env` (gitignored, **nunca commitear**):

| Variable | Descripción |
| --- | --- |
| `SUPABASE_DB_PASSWORD` | Password de la base de datos, requerida por comandos de la CLI que conectan a Postgres |

> Cualquier variable `NEXT_PUBLIC_` es **pública** en el navegador: nunca pongas ahí claves `service_role` ni secretos.

### Comandos útiles

```bash
npm run dev        # servidor de desarrollo (Turbopack)
npm run build      # build de producción
npm start          # servir el build de producción
npm run lint       # ESLint
npx tsc --noEmit   # typecheck
```

No hay test runner configurado; la verificación de UI se hace con Playwright MCP.

## Supabase: MCP y autenticación del equipo

El proyecto se conecta a Supabase de dos formas: desde la app (con las claves públicas de arriba) y desde el agente vía el **MCP de Supabase**.

### 1. MCP de Supabase (OpenCode)

El MCP remoto está configurado en la config **global** de OpenCode (`~/.config/opencode/opencode.json`), no en el `opencode.json` del repo. Cada integrante del equipo debe tenerlo en su propia config:

```json
{
  "mcp": {
    "supabase": {
      "type": "remote",
      "url": "https://mcp.supabase.com/mcp?project_ref=mkiubklmyoxxojdyxnbx&features=docs%2Caccount%2Cdatabase%2Cdebugging%2Cdevelopment%2Cfunctions%2Cbranching",
      "enabled": true
    }
  }
}
```

**Autenticación (una vez por persona):** el servidor hospedado usa OAuth en el navegador, no necesita token manual:

```bash
opencode mcp auth supabase    # abre el navegador para iniciar sesión en Supabase
opencode mcp list             # verificar que el servidor esté autenticado
```

- Cada integrante inicia sesión con **su propia cuenta** de Supabase.
- En el flujo hay que elegir la **organización que contiene el proyecto** `mkiubklmyoxxojdyxnbx`.
- Los permisos dentro de la DB son los que cada persona tiene en Supabase (rol en la organización/proyecto): dar a cada quien el rol mínimo necesario.
- Si el primer uso falla por 401, OpenCode también puede lanzar el flujo automáticamente; `opencode mcp auth supabase` lo fuerza.

### 2. Supabase CLI (login del equipo)

La CLI se usa para migraciones, `link`, deploy de funciones, etc. Cada integrante se autentica con su propia cuenta:

```bash
npm install -g supabase

supabase login
# abre el navegador; el token se guarda en el almacenamiento de credenciales
# del sistema (o en ~/.supabase/access-token como respaldo)
```

Alternativas (recomendadas para CI o para tokens con permisos acotados):

```bash
# Token con scope creado en https://supabase.com/dashboard/account/tokens
supabase login --token sbp_xxx...

# O mediante variable de entorno (tiene prioridad sobre el token guardado)
export SUPABASE_ACCESS_TOKEN="sbp_xxx..."
```

Luego, vincular el CLI al proyecto y verificar:

```bash
supabase link --project-ref mkiubklmyoxxojdyxnbx
supabase whoami
```

> Los comandos que conectan a Postgres (`supabase db push`, `db pull`, …) necesitan además `SUPABASE_DB_PASSWORD`.
>
> El token del CLI **también** autentica el MCP local (`npx -y @supabase/mcp-server-supabase`), que lee `SUPABASE_ACCESS_TOKEN` o el token guardado por `supabase login`. El flujo principal de este repo, sin embargo, es el MCP remoto con OAuth (sección anterior).

### Reglas de seguridad

- Nunca commitear `.env`, `.env.local` ni tokens (`sbp_...`).
- Si un token se expone: revocarlo en [access tokens](https://supabase.com/dashboard/account/tokens) y reportarlo.
- Toda tabla nueva expuesta al Data API lleva **RLS habilitado** antes de dar acceso a `anon`/`authenticated`.

## Base de datos (migraciones)

Todo cambio de schema vive en un archivo SQL versionado:

1. Escribir la migración en `supabase/migrations/YYYYMMDDHHMMSS_nombre.sql`.
2. Commitear el archivo (es la fuente de verdad).
3. Aplicarla con el MCP de Supabase o la CLI (`supabase db push`).
4. Verificar con queries de prueba y revisar los advisors de seguridad.

Schema de referencia (aún no implementado por completo): `../07-DB-Schema/opendaycare-database-schema.md`.

## Modo demo (SPEC 33)

La landing tiene un botón **"Ver demo"** que inicia sesión con una cuenta staff de guardería demo (sandbox: escrituras permitidas, los datos se resetean a mano):

- **Cuenta:** `demo@opendaycare.dev` / `DemoTest123!`
- **Guardería:** "Guardería Demo" (UUID fijo `d3000000-…-d300`), 2 salas, 5 niños, 8 posts (los 7 tipos del enum + 2 anuncios), fotos, reacciones, comentarios y resumen del día.
- La contraseña vive sólo en `app/_actions/demo.ts` (server action): no entra al bundle del cliente.

**Fotos demo:** los placeholders están en `public/demo/`; para (re)subirlas al bucket privado `post-photos`:

```bash
node --env-file=.env.local scripts/upload-demo-photos.mjs
```

Hace login como el staff demo (sin service role) y verifica cada path con URL firmada.

**Reset** (si un visitador ensucia los datos): `scripts/reset-demo.sql` borra todas las filas demo en orden de FK; después reaplicar la migración (es idempotente):

```bash
# 1. correr scripts/reset-demo.sql (dashboard SQL editor o MCP execute_sql)
# 2. reaplicar supabase/migrations/20261202120000_seed_demo_mode.sql
#    (sólo inserta filas faltantes: on conflict do nothing)
```

Los objetos de Storage no se borran con el reset; si hay fotos huérfanas de visitadores, limpiarlas desde el dashboard (Storage → `post-photos`).

## GIF de demo (SPEC 42)

El README muestra un clip de 5-8 s (`docs/screenshots/demo.gif`) con el flujo central: el staff publica un momento y la familia lo ve en su feed. Para regenerarlo:

```bash
# 1. Build local sirviendo en :3000 (el script verifica que haya servidor)
npm run build && npm start

# 2. Grabar el flujo completo (abre una ventana de Chromium, ~15 s)
#    → video crudo en .demo-raw/demo-raw.webm (gitignored)
#    La limpieza previa borra por la UI el post de la corrida anterior.
node scripts/record-demo.mjs

# 3. Detectar los tiempos de corte (cambian en cada corrida)
FF=node_modules/ffmpeg-static/ffmpeg.exe   # o "ffmpeg" si está en el PATH
$FF -i .demo-raw/demo-raw.webm -vf "select='gt(scene,0.25)',showinfo" -f null -

# 4. Recortar los momentos clave y codificar el GIF (paleta reducida)
$FF -i .demo-raw/demo-raw.webm -filter_complex \
  "[0:v]trim=A_INICIO:A_FIN,setpts=PTS-STARTPTS,scale=640:-2,fps=12[a]; \
   [0:v]trim=B_INICIO:B_FIN,setpts=PTS-STARTPTS,scale=640:-2,fps=12[b]; \
   [a][b]concat=n=2:v=1:a=0,split[s0][s1]; \
   [s0]palettegen=max_colors=128[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3" \
  -loop 0 docs/screenshots/demo.gif
```

- Los dos segmentos son **publicación staff** (modal → post en el feed) y **vista familia** (login → post en el feed). Juntos deben quedar en **5-8 s** y el GIF final en **≤3 MB**; si el GIF no entra, entregar MP4 H.264 (`-c:v libx264 -pix_fmt yuv420p`) en vez de GIF.
- `ffmpeg` viene de la devDependency `ffmpeg-static`: no requiere instalar nada aparte.
- El script corre en **ventana visible** (`headless: false`): en modo headless el screencast de Chromium se congela después de una navegación y el video queda congelado en el último frame.

## Estructura

```
app/                  # pantallas (App Router)
references/pantallas/  # prototipos .dc.html — fuente de verdad del diseño
references/screenshots/# capturas de esas pantallas
supabase/migrations/  # migraciones SQL
scripts/               # utilidades locales (upload/reset del modo demo)
specs/                # especificaciones spec-driven (specs/NN-slug.md)
.agents/skills/       # skills del agente (spec, spec-impl, supabase, …)
utils/supabase/       # helpers del cliente Supabase (server/client/middleware)
docs/                 # documentación del repo (development.md, screenshots/)
```

Flujo de trabajo: `/spec` para crear especificaciones → aprobación → `/spec-impl` para implementar → `/spec-verify` para verificar criterios de aceptación.

## Deploy (Vercel)

Producción: **https://open-daycare-three.vercel.app** (proyecto `open-daycare`, team `ariannas-projects-ae480028`, `Vercel CLI 64.5.0`).

**Cómo se publica:** el proyecto está conectado a GitHub (`AriannaCamara/open-daycare`, rama de producción `master`), así que **cada push a `master` despliega en producción solo**. Para publicar a mano desde la máquina local:

```bash
vercel --prod
```

**Variables de entorno:** viven en Vercel (Production y Preview), nunca en el repo.

| Variable | Entornos | Notas |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Production, Preview | URL del proyecto Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Production, Preview | Publishable key |
| `NEXT_PUBLIC_APP_URL` | Production, Preview | `https://open-daycare-three.vercel.app` |
| `RESEND_API_KEY` | Production, Preview | server-side, email de invitación |

- **No** lleva `SUPABASE_SERVICE_ROLE_KEY` ni `SUPABASE_DB_PASSWORD`: la app no los usa en runtime (sesión por cookies + RLS).
- Antes de cada deploy conviene confirmar que `.env.local` (local) y las variables de Vercel apuntan al **mismo** proyecto Supabase: si difieren, el build de producción usa el de Vercel y el login falla en silencio.
- Cualquier variable `NEXT_PUBLIC_` se inyecta en el bundle en tiempo de build: cambiarla en Vercel requiere **redesplegar**.

**Para regenerar `.env.local`:**

```bash
cp .env.local.example .env.local          # y completar con los valores del equipo
# o exportar los valores del proyecto desde Vercel:
vercel env pull .env.local --environment production
```

**Configuración de Supabase Auth (una vez por dominio):** en el dashboard → Authentication → URL Configuration, dejar **Site URL** = dominio de producción y **Redirect URLs** = `<dominio>/reset-password` y `<dominio>/activate-account`, conservando `http://localhost:3000` para el desarrollo local.

**Limitación del plan free de Resend (email de invitación):** el remitente es `onboarding@resend.dev` (dominio no verificado) y Resend **sólo acepta enviar a la dirección de prueba de la cuenta**; cualquier otro destino responde `422 validation_error` ("Invalid `to` field…"). Workaround: usar esa dirección de prueba para verificar el flujo en producción (el link llega con el dominio correcto) y, para destinos reales, verificar un dominio propio en Resend o subir de plan.
