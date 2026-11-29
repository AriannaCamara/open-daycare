# SPEC 30 — Recuperación de contraseña

> **Estado:** Aprobado
> **Depende de:** SPEC 03 (login y activación de cuenta), SPEC 09 (auth y protección de rutas), SPEC 26 (mi cuenta, cambio de contraseña)
> **Fecha:** 2026-11-28
> **Objetivo:** Permitir que staff y parent recuperen su contraseña desde `/login` mediante un enlace de Supabase Auth válido por 1 hora que abre `/reset-password` para definir una nueva contraseña e ingresar directo a su panel.

## Alcance

1. **Link de recuperación en el login** (`app/_components/login-form.tsx`): el `<span>` muerto "¿Olvidaste tu contraseña?" pasa a ser un botón que cambia la vista del formulario a "forgot" (mismo componente, estado `view: "login" | "forgot"`), con campo de email, botón "Enviar enlace" y un enlace "Volver a iniciar sesión" que restaura la vista de login. No se agrega una ruta nueva para esto.
2. **Server action** (`app/_actions/password-reset.ts`): `requestPasswordReset(email)` llama a `supabase.auth.resetPasswordForEmail(email, { redirectTo: NEXT_PUBLIC_APP_URL + "/reset-password" })`. Siempre devuelve `ok` con el mensaje genérico "Si el correo está registrado, te enviamos un enlace para crear una contraseña nueva." — también cuando Supabase devuelve error (se loguea en el servidor), para no revelar si el email tiene cuenta.
3. **Ruta pública** (`app/reset-password/page.tsx` + componente cliente): al montar espera la sesión que arma el cliente de Supabase desde la URL (el link de recuperación viene con el token):
   - Sin sesión (token ausente, vencido o ya usado) → estado de error: "El enlace no es válido o venció. Pedí uno nuevo." con enlace a `/login`.
   - Con sesión → formulario "Nueva contraseña" + "Confirmar contraseña" (mismo mínimo de 6 caracteres y mismo mensaje de error que SPEC 26), botón "Guardar contraseña". `supabase.auth.updateUser({ password })` y, en éxito, `router.push("/")`.
4. **Guard de rutas** (`utils/supabase/middleware.ts`): `/reset-password` entra en `PUBLIC_PATHS` y en la excepción de sesión junto a `/activate-account`, para que la página sea accesible con y sin sesión (el proxy no debe mandarla a `/login` ni sacarla a `/` perdiendo el formulario).
5. El proxy ya redirige `/` al panel por rol, así que staff cae en `/staff` y parent en `/family` sin lógica nueva.

**No incluye (fuera de esta spec):**

- Cambiar la contraseña desde "Mi cuenta" (ya existe en SPEC 26 con `updateUser` y el mismo mínimo de 6 caracteres).
- Reglas de complejidad nuevas para la contraseña (mayúsculas/números/símbolos): se mantiene el mínimo de 6 de SPEC 26.
- Rate limiting propio, captcha o bloqueo por intentos (el límite lo aplica Supabase Auth).
- Edición de la plantilla HTML del email de recuperación de Supabase.
- Preguntas de seguridad, códigos de un solo uso por SMS u otros canales.
- Cambios en la autenticación existente (login, invitaciones, activación).

## Modelo de datos

Sin tablas ni columnas nuevas. El token de recuperación lo genera y valida Supabase Auth (se guarda hasheado en `auth.users.recovery_token` y vence en 1 hora); la app solo consume la sesión que resulta de abrir el enlace.

## Plan de implementación

1. **Action de recuperación**: crear `app/_actions/password-reset.ts` con `requestPasswordReset(email)` (validación básica de formato, `resetPasswordForEmail` con `redirectTo` basado en `NEXT_PUBLIC_APP_URL`, respuesta genérica siempre). → La action se puede invocar desde la consola del navegador; se comprueba con `query_logs` que el email de recuperación salió (este paso valida también el SMTP de Supabase y que `http://localhost:3000/reset-password` esté permitido en Auth → URL Configuration).
2. **Vista "forgot" en el login**: botón en reemplazo del `<span>`, estado `view` en `login-form.tsx`, envío de la action y mensaje genérico de confirmación con enlace de vuelta al login. → Desde `/login` se pide recuperación con cualquier email y siempre se ve el mismo mensaje.
3. **Ruta pública**: `/reset-password` en `PUBLIC_PATHS` + excepción de sesión en `utils/supabase/middleware.ts`, y página `app/reset-password/page.tsx` con los estados de carga y de error (sin formulario todavía). → Abrir `/reset-password` sin token muestra el mensaje de error y no redirige; con sesión sigue en la ruta.
4. **Formulario de nueva contraseña**: añadir a la página el formulario (campo + confirmación, mínimo 6, `updateUser`, `router.push("/")`). → Con una sesión activa se puede abrir `/reset-password`, cambiar la contraseña y quedar logueado.
5. **Flujo completo end-to-end**: generar un enlace de recuperación real para la cuenta de prueba con la admin API server-side (`SUPABASE_SERVICE_ROLE_KEY` de `.env`, sin imprimir la key ni el token), abrirlo en el navegador, guardar contraseña nueva y verificar que la vieja ya no entra y la nueva sí. → El ciclo completo queda probado sin depender de una bandeja de entrada.
6. **Verificación**: Playwright (form en `/login` con ambos mensajes, estados de `/reset-password`, capturas 1440/768/375 en `.playwright-mcp/`), `npm run lint`, `npx tsc --noEmit`, `npm run build`.

## Criterios de aceptación

- [ ] Desde `/login`, "¿Olvidaste tu contraseña?" abre el formulario con campo de email y botón "Enviar enlace", y "Volver a iniciar sesión" regresa al login.
- [ ] Enviar con un email registrado y con uno no registrado muestra exactamente el mismo mensaje (no revela si la cuenta existe).
- [ ] El email de recuperación se envía desde Supabase Auth (visible en `query_logs`) y el enlace apunta a `/reset-password`.
- [ ] Abrir `/reset-password` sin token muestra el estado de error con enlace a `/login`, sin redirección automática.
- [ ] Abrir un enlace de recuperación vencido muestra el mismo estado de error.
- [ ] Abrir un enlace de recuperación válido muestra el formulario "Nueva contraseña" + "Confirmar contraseña".
- [ ] Guardar con menos de 6 caracteres muestra el mismo error que "Mi cuenta"; con 6 o más guarda.
- [ ] Las dos contraseñas no coinciden → error de confirmación y no se guarda.
- [ ] Tras guardar, el usuario queda con sesión y en su panel (`/staff` para staff, `/family` para parent).
- [ ] Con la contraseña vieja el login falla con el error de credenciales; con la nueva entra normalmente.
- [ ] Staff y parent usan el mismo flujo sin diferencias por rol.
- [ ] `/reset-password` no rebota a `/login` cuando hay sesión (el proxy la trata como `/activate-account`).
- [ ] `npm run lint` y `npx tsc --noEmit` sin errores; `npm run build` compila; capturas 1440/768/375 en `.playwright-mcp/`.

## Decisiones tomadas y descartadas

**Del usuario:**

1. **Supabase Auth para el envío**: descartado el flujo con Resend + tabla `password_resets` propia (más código, tabla nueva y superficie de seguridad a auditar). Se acepta el rate limit del SMTP de Supabase (~2-4 emails/hora en plan free).
2. **Mensaje genérico único**: descartado mostrar "Ese email no está registrado" (permitiría enumerar cuentas registradas).
3. **Login automático al panel**: descartado cerrar la sesión del recovery y volver a `/login` con un aviso (el enlace de Supabase ya crea sesión; el proxy redirige al panel por rol).
4. **Vigencia de 1 hora**: descartadas 24 horas (menor ventana de abuso si el email se filtra).
5. **Staff y parent con el mismo formulario**: descartado flujo separado por rol (comparten `/login` y el mismo modal).

**Del implementador:**

6. **Vista inline en `login-form.tsx` en vez de ruta `/forgot-password`**: no agrega ruta pública ni toca el proxy para el paso 1.
7. **`/reset-password` pública y con excepción de sesión**: sin lo primero el proxy manda a `/login` antes de que se intercambie el token; sin la excepción, con sesión la página sería redirigida a `/` perdiendo el formulario.
8. **La página no parsea la URL**: el cliente de Supabase (`createBrowserClient`, `detectSessionInUrl`) arma la sesión desde el hash implícito o el `?code=` de PKCE; la página solo mira si hay sesión al montar, así que sobrevive a un cambio de flujo de Auth.
9. **`NEXT_PUBLIC_APP_URL` como base del `redirectTo`**: misma variable que usan los links de invitación; si falta, se cae a `window.location.origin` en el cliente.
10. **Errores de `resetPasswordForEmail` tragados**: Supabase puede devolver "user not found"; responder siempre `ok` con el mensaje genérico es lo que sostiene la decisión 2.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| El SMTP de Supabase no envía o `localhost:3000/reset-password` no está en las Redirect URLs permitidas | El paso 1 lo verifica con `query_logs`; si falla, agregar la URL en Auth → URL Configuration del proyecto (configuración manual, queda documentada en el paso). |
| Formulario abierto a abuso (spam de emails de recuperación) | Supabase aplica su propio rate limit; se decide no agregar captcha en esta spec. |
| El token se usa en otro navegador (sin la cookie del flujo) | La página detecta que no hay sesión y muestra el estado de error con el enlace a pedir uno nuevo. |
| Uso único o reuso del enlace dentro de la hora | Lo determina Supabase; se verifica empíricamente en el paso 5 y si el comportamiento no es el esperado se documenta aquí. |

## What is **not** in this spec

- Cambio de contraseña desde "Mi cuenta" (SPEC 26 ya lo cubre).
- Complejidad obligatoria de la contraseña (mayúsculas, números, símbolos).
- Captcha, rate limiting propio o detección de bots.
- Plantilla de email personalizada en Supabase.
- Preguntas de seguridad, SMS u otros canales de recuperación.
