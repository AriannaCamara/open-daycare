"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/utils/supabase/client";
import { PawIcon } from "@/app/_components/brand";

type Status = "loading" | "error" | "ready";

const INVALID_LINK_MESSAGE =
  "El enlace no es válido o venció. Pedí uno nuevo.";

// Mismos textos y mínimo que "Mi cuenta" (SPEC 26).
const PASSWORD_MISMATCH_ERROR = "Las contraseñas no coinciden.";
const PASSWORD_SHORT_ERROR = "La contraseña debe tener al menos 6 caracteres.";
const PASSWORD_ERROR = "No se pudo guardar la contraseña. Intentá de nuevo.";
const MIN_PASSWORD_LENGTH = 6;

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FBF4EC] px-10 py-10">
      <div className="w-full max-w-[440px]">{children}</div>
    </div>
  );
}

function BrandMark() {
  return (
    <div className="mb-[22px] flex h-[58px] w-[58px] items-center justify-center rounded-[18px] bg-[linear-gradient(155deg,#F8C3A8,#F2937A)] shadow-[0_12px_26px_-10px_rgba(238,129,100,.65)]">
      <PawIcon size={30} />
    </div>
  );
}

function LoadingState() {
  return (
    <Shell>
      <div className="animate-pulse" aria-busy="true">
        <div className="mb-[22px] h-[58px] w-[58px] rounded-[18px] bg-border" />
        <div className="mb-2 h-8 w-2/3 rounded-lg bg-border" />
        <div className="mb-[26px] h-4 w-full rounded bg-border" />
        <div className="h-[110px] rounded-[16px] bg-border" />
      </div>
    </Shell>
  );
}

function ErrorState() {
  return (
    <Shell>
      <BrandMark />
      <h1 className="mb-2 font-display text-[32px] leading-[1.15] font-semibold text-ink">
        Enlace no válido
      </h1>
      <p className="mb-[26px] text-[15.5px] leading-[1.55] text-muted">
        {INVALID_LINK_MESSAGE}
      </p>
      <p className="text-[14.5px] text-muted">
        <Link href="/login" className="font-extrabold text-[#B3452E]">
          Volver a iniciar sesión
        </Link>
      </p>
    </Shell>
  );
}

// La sesión la arma el cliente de Supabase desde la URL (hash implícito o
// ?code= de PKCE); acá solo miramos si hay sesión al montar. Sin ella, el
// token no es válido o ya se usó.
export function ResetPasswordForm() {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("loading");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getSession().then(({ data }) => {
      setStatus(data.session ? "ready" : "error");
    });
  }, []);

  if (status === "loading") return <LoadingState />;
  if (status === "error") return <ErrorState />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    // El servidor de SPEC 26 es la autoridad; acá validamos igual para no
    // viajar de más, y la misma validación corre en updateUser.
    if (newPassword !== confirmPassword) {
      setPasswordError(PASSWORD_MISMATCH_ERROR);
      return;
    }
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setPasswordError(PASSWORD_SHORT_ERROR);
      return;
    }

    setSaving(true);
    setPasswordError(null);

    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setSaving(false);

    if (error) {
      // p. ej. "Password should be at least 6 characters".
      setPasswordError(error.message || PASSWORD_ERROR);
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <Shell>
      <BrandMark />
      <h1 className="mb-2 font-display text-[32px] leading-[1.15] font-semibold text-ink">
        Nueva contraseña
      </h1>
      <p className="mb-[26px] text-[15.5px] leading-[1.55] text-muted">
        Definí tu contraseña para terminar de recuperar el acceso.
      </p>

      <form noValidate onSubmit={handleSubmit}>
        <div className="mb-[14px]">
          <label
            htmlFor="reset-new-password"
            className="mb-2 block text-[12px] font-extrabold tracking-[0.7px] text-[#94887B]"
          >
            NUEVA CONTRASEÑA
          </label>
          <input
            id="reset-new-password"
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(event) => {
              setNewPassword(event.target.value);
              setPasswordError(null);
            }}
            aria-invalid={passwordError ? true : undefined}
            className="w-full rounded-[14px] border-[1.5px] border-border bg-white px-4 py-[13px] text-[15px] text-ink placeholder:text-[#B6A99B] focus:border-[#F2937A] focus:outline-2 focus:outline-offset-2 focus:outline-[#B3452E]"
          />
        </div>
        <div className="mb-[14px]">
          <label
            htmlFor="reset-confirm-password"
            className="mb-2 block text-[12px] font-extrabold tracking-[0.7px] text-[#94887B]"
          >
            CONFIRMAR CONTRASEÑA
          </label>
          <input
            id="reset-confirm-password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              setPasswordError(null);
            }}
            className="w-full rounded-[14px] border-[1.5px] border-border bg-white px-4 py-[13px] text-[15px] text-ink placeholder:text-[#B6A99B] focus:border-[#F2937A] focus:outline-2 focus:outline-offset-2 focus:outline-[#B3452E]"
          />
        </div>

        {passwordError && (
          <p
            role="alert"
            className="mb-[14px] text-[13.5px] font-semibold text-[#B3452E]"
          >
            {passwordError}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="block w-full cursor-pointer rounded-[15px] bg-[linear-gradient(180deg,#F4977E,#EE8164)] py-[15px] text-[16px] font-extrabold text-white shadow-[0_10px_22px_-8px_rgba(238,129,100,.7)] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {saving ? "Guardando…" : "Guardar contraseña"}
        </button>
      </form>
    </Shell>
  );
}
