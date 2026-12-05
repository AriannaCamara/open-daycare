// Sube las fotos demo desde public/demo/ al bucket privado post-photos.
//
// SPEC 33, paso 2: las fotos viven en el bucket (no se sirven desde /public)
// porque el feed las resuelve con createSignedUrls. Usa login como el staff
// demo en lugar de service role: además de subir, valida que las policies de
// storage (can_edit_post) aceptan a esa cuenta.
//
// Uso (sólo local, nunca se despliega):
//   node scripts/upload-demo-photos.mjs

import { createClient } from "@supabase/supabase-js";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const DEMO_EMAIL = "demo@opendaycare.dev";
const DEMO_PASSWORD = "DemoTest123!";
const BUCKET = "post-photos";

// Mismo path que inserta la migración seed_demo_mode en post_photos.url:
// demo/<post_id>/<n>.jpg — storage.foldername(name)[2] es el post_id.
const PHOTOS = [
  { file: "blocks-1.jpg", path: "demo/d3000000-0000-4000-8000-00000000d335/1.jpg" },
  { file: "blocks-2.jpg", path: "demo/d3000000-0000-4000-8000-00000000d335/2.jpg" },
];

if (!SUPABASE_URL || !PUBLISHABLE_KEY) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY en .env.local");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, PUBLISHABLE_KEY);

const { data: auth, error: signInError } = await supabase.auth.signInWithPassword({
  email: DEMO_EMAIL,
  password: DEMO_PASSWORD,
});
if (signInError) {
  console.error("No se pudo iniciar sesión como demo:", signInError.message);
  process.exit(1);
}
console.log(`Sesión iniciada como ${auth.user.email}`);

const root = path.dirname(fileURLToPath(import.meta.url));
let failed = false;

for (const { file, path: storagePath } of PHOTOS) {
  const bytes = await readFile(path.join(root, "..", "public", "demo", file));
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, bytes, { contentType: "image/jpeg", upsert: true });
  if (error) {
    console.error(`Fallo al subir ${file} → ${storagePath}:`, error.message);
    failed = true;
    continue;
  }
  console.log(`Subida ${file} → ${storagePath}`);
}

// Verificación: la misma lectura que hace el feed (URL firmada).
for (const { path: storagePath } of PHOTOS) {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(storagePath, 60);
  if (error || !data?.signedUrl) {
    console.error(`No se pudo firmar ${storagePath}:`, error?.message);
    failed = true;
    continue;
  }
  const head = await fetch(data.signedUrl, { method: "HEAD" });
  if (!head.ok) {
    console.error(`Signed URL no resuelve (${head.status}) para ${storagePath}`);
    failed = true;
    continue;
  }
  console.log(`OK signed URL (${head.status}) → ${storagePath}`);
}

await supabase.auth.signOut();
process.exit(failed ? 1 : 0);
