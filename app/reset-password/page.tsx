import type { Metadata } from "next";
import { ResetPasswordForm } from "@/app/_components/reset-password-form";

// Sin la marca: el template del layout ya la agrega ("%s · Huellitas").
export const metadata: Metadata = {
  title: "Recuperar contraseña",
};

export default function ResetPasswordPage() {
  return <ResetPasswordForm />;
}
