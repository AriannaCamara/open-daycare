import { expect, test, type Page } from "@playwright/test";

// SPEC 41 — flujo staff: crear un post con marcador [e2e], verlo en el feed y
// borrarlo desde su menú. El test se limpia a sí mismo: la demo no queda
// ensuciada ni si el caso falla a mitad de camino.

const DEMO_EMAIL = "demo@opendaycare.dev";
const DEMO_PASSWORD = "DemoTest123!";
const MARKER = "[e2e]";

async function loginAsDemo(page: Page) {
  await page.goto("/login");
  await page.locator("#login-email").fill(DEMO_EMAIL);
  await page.locator("#login-password").fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await page.waitForURL(/\/staff$/);
}

function markerPosts(page: Page) {
  return page.locator("article").filter({ hasText: MARKER });
}

// Borra por la UI cualquier post con el marcador que haya quedado de una
// corrida anterior. Si el card no ofrece "Borrar" (no es de esta cuenta)
// sale del bucle para no quedarse colgada.
async function cleanMarkerPosts(page: Page) {
  for (let guard = 0; guard < 10; guard += 1) {
    const post = markerPosts(page).first();
    if ((await post.count()) === 0) return;

    const deleteButton = post.getByRole("button", {
      name: "Borrar",
      exact: true,
    });
    if ((await deleteButton.count()) === 0) return;
    await deleteButton.click();

    const dialog = page
      .locator("div.fixed.inset-0")
      .filter({ hasText: "¿Borrar la publicación?" });
    await dialog.getByRole("button", { name: "Borrar", exact: true }).click();

    await expect(markerPosts(page)).toHaveCount(0);
  }
}

test.beforeEach(async ({ page }) => {
  await loginAsDemo(page);
  await cleanMarkerPosts(page);
});

test("crea un post [e2e], aparece en el feed y se borra sin residuo", async ({
  page,
}) => {
  const marker = `${MARKER} ${Date.now()}`;

  // Crear: el CTA del feed abre el modal de publicación.
  await page.getByRole("button", { name: /Compartí un momento/ }).click();

  const modal = page.locator("form").filter({
    hasText: "Nueva publicación",
  });
  await modal.getByRole("button", { name: "Actividad", exact: true }).click();
  await modal.getByRole("button", { name: "Toda la sala" }).click();
  await modal.getByPlaceholder("Contá cómo le fue hoy…").fill(marker);
  await modal.getByRole("button", { name: "Publicar", exact: true }).click();

  // Aparece en el feed.
  const post = page.locator("article").filter({ hasText: marker });
  await expect(post).toHaveCount(1);
  await expect(post).toContainText(marker);

  // Borrar desde el menú de la tarjeta + confirmación del diálogo.
  await post.getByRole("button", { name: "Borrar", exact: true }).click();
  const dialog = page
    .locator("div.fixed.inset-0")
    .filter({ hasText: "¿Borrar la publicación?" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Borrar", exact: true }).click();

  // Ya no aparece.
  await expect(markerPosts(page)).toHaveCount(0);
});
