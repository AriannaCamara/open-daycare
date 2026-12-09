// SPEC 42 — graba el flujo central de la demo con Playwright (context.recordVideo):
// login staff → publica un momento desde el modal → logout → login familia →
// el post aparece en el feed familiar. El video crudo queda en .demo-raw/
// (gitignored); el recorte y la optimización a docs/screenshots/demo.* se hacen
// aparte (proceso documentado en docs/development.md).
//
// Uso (requiere un build local sirviendo, por defecto en :3000):
//   npm run build && npm start
//   node scripts/record-demo.mjs

import { chromium } from "playwright";
import { mkdir, readdir, rename, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const BASE_URL = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const STAFF_EMAIL = "demo@opendaycare.dev";
const STAFF_PASSWORD = "DemoTest123!";
const FAMILY_EMAIL = "familia@opendaycare.dev";
const FAMILY_PASSWORD = "FamiliaTest123!";

// Texto fijo del post grabado: permite borrar los residuos de corridas
// anteriores sin dejar marcadores visibles en el video. Solo datos demo.
const POST_BODY = "Pintamos con esponjas y salió un mural lleno de colores 🎨";

const VIEWPORT = { width: 1280, height: 720 };

const root = path.dirname(fileURLToPath(import.meta.url));
const VIDEO_DIR = path.join(root, "..", ".demo-raw");

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function login(page, email, password) {
  await page.goto(`${BASE_URL}/login`);
  await page.locator("#login-email").fill(email);
  await page.locator("#login-password").fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
}

// Borra por la UI los posts residuales con el mismo texto (corridas
// anteriores). Devuelve la cantidad de posts borrados. Si el card no ofrece
// "Borrar" (no es de esta cuenta) se detiene para no quedar colgada.
async function deleteExistingPost(page) {
  let deleted = 0;
  const posts = page.locator("article").filter({ hasText: POST_BODY });
  // Guard: evita bucles infinitos si el borrado no surte efecto.
  for (let guard = 0; guard < 10; guard += 1) {
    const count = await posts.count();
    if (count === 0) return deleted;

    const deleteButton = posts
      .first()
      .getByRole("button", { name: "Borrar", exact: true });
    if ((await deleteButton.count()) === 0) return deleted;
    await deleteButton.click();

    const dialog = page
      .locator("div.fixed.inset-0")
      .filter({ hasText: "¿Borrar la publicación?" });
    await dialog.getByRole("button", { name: "Borrar", exact: true }).click();

    // Espera a que baje el conteo: .first() se re-resuelve después del
    // borrado y apuntaría al siguiente post, no al que se acaba de borrar.
    const deadline = Date.now() + 10_000;
    while ((await posts.count()) >= count && Date.now() < deadline) {
      await sleep(250);
    }
    if ((await posts.count()) >= count) {
      throw new Error("el borrado del post residual no surtió efecto");
    }
    deleted += 1;
  }
  return deleted;
}

// El shell PPR de /staff llega antes que los posts: esperar a que el feed
// tenga al menos un artículo antes de revisar o grabar evita la carrera que
// deja residuos sin borrar.
async function waitForStaffFeed(page) {
  await page.getByRole("heading", { name: "Buenas, Demo" }).waitFor();
  await page
    .locator("article")
    .first()
    .waitFor({ state: "visible", timeout: 20_000 })
    .catch(() => {});
}

// Preflight: sirve un error claro si no hay servidor local.
try {
  await fetch(BASE_URL);
} catch {
  console.error(`No hay servidor en ${BASE_URL}. Corré primero: npm run build && npm start`);
  process.exit(1);
}

// headless: false → el screencast de Chromium deja de enviar frames en modo
// headless tras una navegación con streaming (el video queda congelado en el
// último frame); con ventana visible la captura sigue viva.
const browser = await chromium.launch({ headless: false });

try {
  // 1. Limpieza previa (contexto sin grabar): la demo no acumula posts por corrida.
  const prepContext = await browser.newContext({ viewport: VIEWPORT });
  const prepPage = await prepContext.newPage();
  await login(prepPage, STAFF_EMAIL, STAFF_PASSWORD);
  await prepPage.waitForURL(/\/staff$/);
  await waitForStaffFeed(prepPage);
  const deleted = await deleteExistingPost(prepPage);
  if (deleted > 0) {
    console.log(`Se eliminaron ${deleted} post(s) residual(es) de corridas anteriores.`);
  }
  await prepContext.close();

  // 2. Grabación del flujo completo en ventana limpia 1280x720.
  await rm(VIDEO_DIR, { recursive: true, force: true });
  await mkdir(VIDEO_DIR, { recursive: true });

  const context = await browser.newContext({
    viewport: VIEWPORT,
    recordVideo: { dir: VIDEO_DIR, size: VIEWPORT },
  });
  const page = await context.newPage();

  // a) Login staff.
  await login(page, STAFF_EMAIL, STAFF_PASSWORD);
  await page.waitForURL(/\/staff$/);
  await waitForStaffFeed(page);
  await sleep(1200);

  // b) Publicar un momento desde el modal.
  await page.getByRole("button", { name: /Compartí un momento/ }).click();
  const modal = page.locator("form").filter({ hasText: "Nueva publicación" });
  await modal.getByRole("button", { name: "Actividad", exact: true }).click();
  // Etiqueta a Valentina: la RLS solo muestra a la familia los posts de sus hijos.
  await modal.getByRole("button", { name: /Valentina/ }).click();
  // Escritura carácter a carácter para que se vea en el video.
  await modal
    .getByPlaceholder("Contá cómo le fue hoy…")
    .pressSequentially(POST_BODY, { delay: 25 });
  await modal.getByRole("button", { name: "Publicar", exact: true }).click();
  await page
    .locator("article")
    .filter({ hasText: POST_BODY })
    .first()
    .waitFor({ state: "visible", timeout: 20_000 });
  await sleep(1500);

  // c) Logout y login con la cuenta familia.
  await page.getByTitle("Cerrar sesión").click();
  await page.waitForURL((url) => url.pathname === "/");
  await login(page, FAMILY_EMAIL, FAMILY_PASSWORD);
  await page.waitForURL(/\/family$/);

  // d) El post recién publicado aparece en el feed familiar: esperar el
  //    artículo (no solo el texto) garantiza que el feed terminó de cargar.
  const familyPost = page
    .locator("article")
    .filter({ hasText: POST_BODY })
    .first();
  await familyPost.waitFor({ state: "visible", timeout: 30_000 });
  await sleep(2500);

  // El video se finaliza al cerrar el context.
  await context.close();

  const rawFile = (await readdir(VIDEO_DIR)).find((file) => file.endsWith(".webm"));
  if (!rawFile) {
    throw new Error("Playwright no guardó ningún video.");
  }
  const rawPath = path.join(VIDEO_DIR, "demo-raw.webm");
  await rename(path.join(VIDEO_DIR, rawFile), rawPath);
  console.log(`Video crudo listo: ${rawPath}`);
} catch (error) {
  console.error("Fallo la grabación:", error.message);
  process.exitCode = 1;
} finally {
  await browser.close();
}
