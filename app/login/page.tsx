import type { Metadata } from "next";
import { LoginForm } from "@/app/_components/login-form";

// Sin la marca: el template del layout ya la agrega ("%s · Huellitas").
export const metadata: Metadata = {
  title: "Iniciar sesión",
};

export default function LoginPage() {
  return <LoginForm />;
}
