"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

// SPEC 33: login de una sola pulsación para revisores. La contraseña vive
// sólo aquí (server action): nunca entra al bundle del cliente.
const DEMO_EMAIL = "demo@opendaycare.dev";
const DEMO_PASSWORD = "DemoTest123!";

// Cierra la sesión previa (si la hubiera) y entra como staff demo. La cuenta
// es staff por diseño, así que se redirige directo a /staff: un redirect a "/"
// haría que el proxy lo mande de vuelta, y en ese rebote el history queda
// desincronizado (árbol de /staff con la URL en "/"). Cualquier fallo vuelve
// al login sin detalle (no exponemos si la cuenta demo existe o no).
export async function loginAsDemo(): Promise<void> {
  const supabase = await createClient();

  await supabase.auth.signOut();

  const { error } = await supabase.auth.signInWithPassword({
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
  });

  if (error) {
    console.error("Demo login failed:", error.code);
    redirect("/login");
  }

  redirect("/staff");
}
