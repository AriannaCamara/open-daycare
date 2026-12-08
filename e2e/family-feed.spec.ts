import { expect, test, type Locator, type Page } from "@playwright/test";

// SPEC 41 — flujo familia: login con la cuenta familia demo, /family muestra
// al hijo y su feed, y la reacción (corazón) se puede marcar y desmarcar sin
// dejar residuo en la demo.

const FAMILY_EMAIL = "familia@opendaycare.dev";
const FAMILY_PASSWORD = "FamiliaTest123!";

// Post del seed etiquetado a Valentina Ruiz (SPEC 33): su presencia en el
// feed familiar prueba que la RLS lee el vínculo parent_children.
const CHILD_POST = "Valentina probó la pera por primera vez";

async function loginAsFamily(page: Page) {
  await page.goto("/login");
  await page.locator("#login-email").fill(FAMILY_EMAIL);
  await page.locator("#login-password").fill(FAMILY_PASSWORD);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await page.waitForURL(/\/family$/);
}

// Clic en el corazón esperando el POST del server action. Devuelve false si no
// hubo POST (clic caído, p. ej. antes de hidratar tras un reload): el caller
// reintenta en vez de quedarse colgado — waitForResponse sin timeout propio
// esperaría hasta agotar el test.
async function clickLike(page: Page, like: Locator): Promise<boolean> {
  const responsePromise = page
    .waitForResponse((r) => r.request().method() === "POST", { timeout: 10_000 })
    .catch(() => null);
  await like.click();
  return (await responsePromise) !== null;
}

// Clic + verificación del estado en la DB (leyendo con reload, no confiando en
// la latencia del refresh del RSC). Reintenta si el clic no registró.
async function driveLike(
  page: Page,
  like: Locator,
  expected: number,
): Promise<void> {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    await clickLike(page, like);
    if ((await countAfterReload(page, like)) === expected) return;
  }
  throw new Error(`la reacción no llegó al contador esperado (${expected})`);
}

// Lee el contador recargando: garantiza el estado que quedó en la DB sin
// confiar en la latencia del refresh del RSC (flaky bajo carga).
async function countAfterReload(page: Page, like: Locator) {
  await page.reload();
  return Number(((await like.textContent()) ?? "").replace(/\D/g, ""));
}

test("login familia → /family muestra al hijo y su feed", async ({ page }) => {
  await loginAsFamily(page);

  await expect(page).toHaveURL(/\/family$/);
  await expect(page.getByRole("heading", { name: "Hola, Familia" })).toBeVisible();

  // Filtro por hijo: pill con el nombre de Valentina.
  await expect(page.getByRole("button", { name: "Valentina" })).toBeVisible();

  // Feed poblado con el post etiquetado a su hija.
  await expect(page.getByText(CHILD_POST)).toBeVisible();
});

test("la reacción se marca y desmarca sin dejar residuo", async ({ page }) => {
  await loginAsFamily(page);

  const post = page.locator("article").filter({ hasText: CHILD_POST });
  await expect(post).toHaveCount(1);

  const like = post.getByRole("button", { name: "Me gusta" });
  const initial = await countAfterReload(page, like);

  try {
    // Marcar: el contador sube (verificado contra la DB, no contra el refresh).
    await driveLike(page, like, initial + 1);
  } finally {
    // Siempre se vuelve al estado original: la demo queda sin residuo aunque
    // el assert anterior falle a mitad de camino.
    if ((await countAfterReload(page, like)) !== initial) {
      await driveLike(page, like, initial);
    }
    expect(
      await countAfterReload(page, like),
      "el contador debe quedar en el valor original",
    ).toBe(initial);
  }
});
