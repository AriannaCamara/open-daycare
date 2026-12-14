"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { AuthError } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/client";
import { requestPasswordReset } from "@/app/_actions/password-reset";
import { loginAsDemo } from "@/app/_actions/demo";
import { BRAND_NAME, DAYCARE_NAME, PawIcon } from "@/app/_components/brand";

type LoginValues = { email: string; password: string };
type FieldErrors<K extends string> = Partial<Record<K, string>>;
type View = "login" | "forgot";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function mapAuthError(error: AuthError): string {
  if (error.code === "invalid_credentials") {
    return "Email o contraseña incorrectos.";
  }
  if (error.code === "email_not_confirmed") {
    return "Tu email aún no está confirmado.";
  }
  return "No pudimos iniciar sesión. Intentá de nuevo.";
}

export function LoginForm() {
  const router = useRouter();
  const [view, setView] = useState<View>("login");
  const [values, setValues] = useState<LoginValues>({
    email: "",
    password: "",
  });
  const [errors, setErrors] = useState<FieldErrors<keyof LoginValues | "form">>(
    {},
  );
  const [submitting, setSubmitting] = useState(false);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  function switchView(next: View) {
    setView(next);
    setErrors({});
    setSentMessage(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors: FieldErrors<keyof LoginValues> = {};
    if (!values.email.trim()) {
      nextErrors.email = "Ingresá tu email.";
    } else if (!emailPattern.test(values.email.trim())) {
      nextErrors.email = "El email no tiene un formato válido.";
    }
    if (!values.password) {
      nextErrors.password = "Ingresá tu contraseña.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: values.email.trim(),
      password: values.password,
    });
    setSubmitting(false);

    if (error) {
      setErrors({ form: mapAuthError(error) });
      return;
    }

    router.push("/");
    router.refresh();
  }

  function clearFormError() {
    setErrors((current) =>
      current.form ? { ...current, form: undefined } : current,
    );
  }

  async function handleForgotSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const email = values.email.trim();
    if (!email) {
      setErrors({ email: "Ingresá tu email." });
      return;
    }
    if (!emailPattern.test(email)) {
      setErrors({ email: "El email no tiene un formato válido." });
      return;
    }

    setErrors({});
    setSubmitting(true);
    // El servidor siempre responde el mensaje genérico (no revela cuentas).
    const result = await requestPasswordReset(email, window.location.origin);
    setSubmitting(false);

    if (!result.ok) {
      setErrors({ form: result.error });
      return;
    }

    setSentMessage(result.message);
  }

  return (
    <div className="grid min-h-screen grid-cols-1 bg-[#FBF4EC] md:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden bg-[linear-gradient(155deg,#F6A98E_0%,#F2937A_45%,#EC7E62_100%)] p-14 text-white md:flex md:flex-col md:justify-between">
        <div className="absolute -top-[140px] -right-[120px] h-[420px] w-[420px] rounded-full bg-white/12" />
        <div className="absolute -bottom-[110px] -left-[80px] h-[300px] w-[300px] rounded-full bg-white/10" />

        <div className="relative flex items-center gap-[13px]">
          <div className="flex h-[46px] w-[46px] items-center justify-center rounded-[14px] bg-white/22">
            <PawIcon size={26} />
          </div>
          <span className="font-display text-[21px] font-semibold tracking-[.5px]">
            {BRAND_NAME}
          </span>
        </div>

        <div className="relative">
          <h1 className="mb-[18px] font-display text-[42px] leading-[1.12] font-semibold">
            El día de cada niño,
            <br />
            compartido con su familia.
          </h1>
          <p className="m-0 max-w-[430px] text-[17px] leading-[1.6] text-white/92">
            Publicá momentos, gestioná las salas y mantené a las familias cerca,
            desde un solo lugar.
          </p>
        </div>

        <div className="relative text-[14px] text-white/90">
          🌿 {DAYCARE_NAME}
        </div>
      </div>

      <main className="flex flex-col items-center justify-center gap-5 px-10 py-10">
        <form
          noValidate
          onSubmit={view === "login" ? handleSubmit : handleForgotSubmit}
          className="w-full max-w-[392px]"
        >
          {view === "login" ? (
            <>
              <h2 className="mb-1.5 font-display text-[30px] font-semibold text-ink">
                Iniciar sesión
              </h2>
              <p className="mb-7 text-[15px] text-muted">
                Ingresá para ver el día de hoy.
              </p>
            </>
          ) : (
            <>
              <h2 className="mb-1.5 font-display text-[30px] font-semibold text-ink">
                Recuperar contraseña
              </h2>
              <p className="mb-7 text-[15px] text-muted">
                Ingresá tu email y te enviamos un enlace para crear una
                contraseña nueva.
              </p>
            </>
          )}

          <label
            htmlFor="login-email"
            className="mb-2 block text-[12px] font-extrabold tracking-[.7px] text-muted"
          >
            EMAIL
          </label>
          <input
            id="login-email"
            type="email"
            value={values.email}
            onChange={(event) => {
              clearFormError();
              setValues((current) => ({ ...current, email: event.target.value }));
            }}
            placeholder="tu@email.com"
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? "login-email-error" : undefined}
            className={`mb-1 w-full rounded-[14px] border-[1.5px] bg-white px-4 py-[14px] text-[15px] text-ink placeholder:text-[#B6A99B] focus:border-[#F2937A] focus:outline-2 focus:outline-offset-2 focus:outline-[#B3452E] ${
              errors.email ? "border-[#D9583C]" : "border-[#EADFD0]"
            }`}
          />
          {errors.email && (
            <p
              id="login-email-error"
              role="alert"
              className="mb-2 text-[13px] font-semibold text-[#B3452E]"
            >
              {errors.email}
            </p>
          )}

          {view === "login" && (
            <>
              <label
                htmlFor="login-password"
                className="mb-2 mt-4 block text-[12px] font-extrabold tracking-[.7px] text-muted"
              >
                CONTRASEÑA
              </label>
              <input
                id="login-password"
                type="password"
                value={values.password}
                onChange={(event) => {
                  clearFormError();
                  setValues((current) => ({
                    ...current,
                    password: event.target.value,
                  }));
                }}
                placeholder="••••••••"
                aria-invalid={errors.password ? true : undefined}
                aria-describedby={
                  errors.password ? "login-password-error" : undefined
                }
                className={`w-full rounded-[14px] border-[1.5px] bg-white px-4 py-[14px] text-[15px] text-ink placeholder:text-[#B6A99B] focus:border-[#F2937A] focus:outline-2 focus:outline-offset-2 focus:outline-[#B3452E] ${
                  errors.password ? "border-[#D9583C]" : "border-[#EADFD0]"
                }`}
              />
              {errors.password && (
                <p
                  id="login-password-error"
                  role="alert"
                  className="mb-2 mt-2 text-[13px] font-semibold text-[#B3452E]"
                >
                  {errors.password}
                </p>
              )}
              <div className="mb-5 mt-2 text-right">
                <button
                  type="button"
                  onClick={() => switchView("forgot")}
                  className="cursor-pointer text-[13.5px] text-muted underline decoration-transparent underline-offset-2 hover:text-[#B3452E] hover:decoration-[#B3452E]"
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>

              {errors.form && (
                <p
                  role="alert"
                  className="mb-3 text-[13.5px] font-semibold text-[#B3452E]"
                >
                  {errors.form}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="block w-full cursor-pointer rounded-[15px] bg-[linear-gradient(180deg,#F4977E,#EE8164)] py-[15px] text-[16px] font-extrabold text-white shadow-[0_10px_22px_-8px_rgba(238,129,100,.7)] disabled:cursor-not-allowed disabled:opacity-70"
              >
                Iniciar sesión
              </button>

              <p className="mt-6 text-center text-[14.5px] text-muted">
                ¿Te invitó la guardería?{" "}
                <Link
                  href="/activate-account"
                  className="font-extrabold text-[#B3452E]"
                >
                  Activá tu cuenta
                </Link>
              </p>
            </>
          )}

          {view === "forgot" && !sentMessage && (
            <>
              {errors.form && (
                <p
                  role="alert"
                  className="mb-3 text-[13.5px] font-semibold text-[#B3452E]"
                >
                  {errors.form}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-5 block w-full cursor-pointer rounded-[15px] bg-[linear-gradient(180deg,#F4977E,#EE8164)] py-[15px] text-[16px] font-extrabold text-white shadow-[0_10px_22px_-8px_rgba(238,129,100,.7)] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {submitting ? "Enviando..." : "Enviar enlace"}
              </button>

              <p className="mt-6 text-center text-[14.5px] text-muted">
                <button
                  type="button"
                  onClick={() => switchView("login")}
                  className="cursor-pointer font-extrabold text-[#B3452E]"
                >
                  Volver a iniciar sesión
                </button>
              </p>
            </>
          )}

          {view === "forgot" && sentMessage && (
            <>
              <p
                role="status"
                className="mb-6 rounded-[14px] border-[1.5px] border-[#CFE3CD] bg-[#F1F8F0] px-4 py-3.5 text-[14.5px] leading-[1.55] text-[#3F6B3C]"
              >
                {sentMessage}
              </p>
              <button
                type="button"
                onClick={() => switchView("login")}
                className="block w-full cursor-pointer rounded-[15px] bg-[linear-gradient(180deg,#F4977E,#EE8164)] py-[15px] text-[16px] font-extrabold text-white shadow-[0_10px_22px_-8px_rgba(238,129,100,.7)]"
              >
                Volver a iniciar sesión
              </button>
            </>
          )}
        </form>

        {/* Acceso directo a la demo: sin cuenta ni invitación (SPEC 33). */}
        {view === "login" && (
          <form action={loginAsDemo} className="w-full max-w-[392px]">
            <button
              type="submit"
              className="block w-full cursor-pointer rounded-[15px] border-[1.5px] border-[#EADFD0] bg-white py-[14px] text-[16px] font-extrabold text-[#B3452E] transition-colors hover:bg-[#FDF6EF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B3452E]"
            >
              Ver demo sin registro
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
