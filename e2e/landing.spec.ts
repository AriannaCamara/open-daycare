import { expect, test } from "@playwright/test";

// SPEC 41 — la landing carga y el botón "Ver demo" (server action loginAsDemo)
// entra al panel staff con los posts del seed de la SPEC 33.

test("la landing carga con su hero y el CTA de login", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle(/Huellitas/);
  await expect(
    page.getByRole("heading", { level: 1, name: /El día de cada niño/ }),
  ).toBeVisible();
  // Dos links con el mismo texto (hero y cierre): el del hero es el primero.
  await expect(
    page.getByRole("link", { name: "Iniciar sesión" }).first(),
  ).toBeVisible();
});

test('el botón "Ver demo" entra al panel staff con los posts del seed', async ({
  page,
}) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Ver demo" }).click();

  await page.waitForURL(/\/staff$/);
  await expect(page).toHaveURL(/\/staff$/);

  // Saludo del panel staff con el nombre de la cuenta demo.
  await expect(page.getByRole("heading", { name: "Buenas, Demo" })).toBeVisible();

  // Post anuncio del seed (SPEC 33): confirma que el feed está poblado.
  await expect(
    page.getByText("¡Bienvenidos a la Guardería Demo!"),
  ).toBeVisible();
});
