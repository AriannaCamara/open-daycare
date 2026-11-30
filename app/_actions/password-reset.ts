"use server";

import { createClient } from "@/utils/supabase/server";

const INVALID_EMAIL_ERROR = "El email no tiene un formato válido.";

// Respuesta única para cualquier email (registrado o no): evita que el
// formulario permita enumerar cuentas existentes.
const GENERIC_MESSAGE =
  "Si el correo está registrado, te enviamos un enlace para crear una contraseña nueva.";

export type PasswordResetResult =
  | { ok: true; message: string }
  | { ok: false; error: string };

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Pide el enlace de recuperación vía Supabase Auth. El redirectTo apunta a
// /reset-password; base = NEXT_PUBLIC_APP_URL y, si falta, el origin que
// manda el cliente (window.location.origin).
export async function requestPasswordReset(
  email: string,
  origin?: string,
): Promise<PasswordResetResult> {
  if (!email || !isValidEmail(email)) {
    return { ok: false, error: INVALID_EMAIL_ERROR };
  }

  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL ?? origin ?? "http://localhost:3000";

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${baseUrl}/reset-password`,
  });

  // Cualquier error (user not found, rate limit, SMTP caído) se traga y se
  // loguea en el servidor: al cliente siempre le llega el mensaje genérico.
  if (error) {
    console.error("[password-reset] resetPasswordForEmail failed:", error.code, error.message);
  }

  return { ok: true, message: GENERIC_MESSAGE };
}
