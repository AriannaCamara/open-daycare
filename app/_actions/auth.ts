"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

// Logout que termina en la landing. Va en server action y no en router.push:
// al iniciar sesión el login hace push("/") y el proxy devuelve 307 → panel,
// así que el router cachea esa entrada y un push("/") posterior rebota al
// panel recién abandonado. redirect() desde el servidor sí fuerza la
// resolución real de "/" (con la sesión ya cerrada, la landing estática).
export async function logoutToLanding(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
