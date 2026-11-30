import type { Metadata } from "next";
import { BRAND_NAME } from "@/app/_components/brand";
import { ResetPasswordForm } from "@/app/_components/reset-password-form";

export const metadata: Metadata = {
  title: `Recuperar contraseña · ${BRAND_NAME}`,
};

export default function ResetPasswordPage() {
  return <ResetPasswordForm />;
}
