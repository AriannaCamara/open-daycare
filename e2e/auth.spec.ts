import { expect, test, type Page } from "@playwright/test";

// SPEC 41 — login con credenciales demo, protección de rutas y logout.

const DEMO_EMAIL = "demo@opendaycare.dev";
const DEMO_PASSWORD = "DemoTest123!";

async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.locator("#login-email").fill(email);
  await page.locator("#login-password").fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
}

test("login con credenciales demo entra a /staff", async ({ page }) => {
  await login(page, DEMO_EMAIL, DEMO_PASSWORD);

  await page.waitForURL(/\/staff$/);
  await expect(page).toHaveURL(/\/staff$/);
  await expect(page.getByRole("heading", { name: "Buenas, Demo" })).toBeVisible();
});

test("visitar /staff sin sesión redirige a /login", async ({ page }) => {
  await page.goto("/staff");

  await page.waitForURL(/\/login$/);
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Iniciar sesión" })).toBeVisible();
});

test('"Cerrar sesión" vuelve a la landing', async ({ page }) => {
  await login(page, DEMO_EMAIL, DEMO_PASSWORD);
  await page.waitForURL(/\/staff$/);

  await page.getByTitle("Cerrar sesión").click();

  await page.waitForURL((url) => url.pathname === "/");
  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /El día de cada niño/ }),
  ).toBeVisible();

  // La sesión quedó borrada: /staff ya no es accesible.
  await page.goto("/staff");
  await page.waitForURL(/\/login$/);
  await expect(page).toHaveURL(/\/login$/);
});
