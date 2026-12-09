import { expect, test, type Page } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";

// SPEC 43 — regresión de accesibilidad WCAG 2.2 AA con axe-core: el test
// falla si aparece cualquier violación "serious" o "critical" en las
// pantallas clave. Los "minor/moderate" quedan fuera (decisión 3 de la spec).

const TAGS = ["wcag2a", "wcag2aa", "wcag22a", "wcag22aa"];
const BLOCKING_IMPACTS = new Set(["serious", "critical"]);

const STAFF_EMAIL = "demo@opendaycare.dev";
const STAFF_PASSWORD = "DemoTest123!";
const FAMILY_EMAIL = "familia@opendaycare.dev";
const FAMILY_PASSWORD = "FamiliaTest123!";

async function login(page: Page, email: string, password: string, dest: RegExp) {
  await page.goto("/login");
  await page.locator("#login-email").fill(email);
  await page.locator("#login-password").fill(password);
  await page.getByRole("button", { name: /Iniciar sesi/ }).click();
  await page.waitForURL(dest);
}

// Red de seguridad: sin violaciones blocking en la pantalla indicada.
// fonts.ready + networkidle evitan falsos positivos por medición a medias
// (el tamaño/ peso de la fuente cambia el umbral de contraste de axe).
async function expectNoAxeViolations(page: Page, screen: string) {
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);

  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const blocking = results.violations.filter(
    (v) => !!v.impact && BLOCKING_IMPACTS.has(v.impact),
  );

  const details = blocking
    .map((v) => {
      const nodes = v.nodes
        .slice(0, 5)
        .map((n) => `        ${n.target.join(" ")}`)
        .join("\n");
      return `  [${v.impact}] ${v.id} — ${v.help} (${v.nodes.length} nodos)\n${nodes}`;
    })
    .join("\n");

  expect(
    blocking,
    `Violaciones serious/critical de axe en ${screen}:\n${details}`,
  ).toEqual([]);
}

test("landing sin violaciones axe", async ({ page }) => {
  await page.goto("/");
  await expectNoAxeViolations(page, "landing /");
});

test("login sin violaciones axe", async ({ page }) => {
  await page.goto("/login");
  await expectNoAxeViolations(page, "login /login");
});

test("feed staff sin violaciones axe", async ({ page }) => {
  await login(page, STAFF_EMAIL, STAFF_PASSWORD, /\/staff$/);
  await expectNoAxeViolations(page, "feed staff /staff");
});

test("feed familia sin violaciones axe", async ({ page }) => {
  await login(page, FAMILY_EMAIL, FAMILY_PASSWORD, /\/family$/);
  await expectNoAxeViolations(page, "feed familia /family");
});

test("perfil del niño sin violaciones axe", async ({ page }) => {
  await login(page, FAMILY_EMAIL, FAMILY_PASSWORD, /\/family$/);
  await page.goto("/family/kids");
  await page.locator('a[href*="/family/kids/"]').first().click();
  await page.waitForURL(/\/family\/kids\/.+$/);
  await expectNoAxeViolations(page, `perfil niño (${new URL(page.url()).pathname})`);
});

test("resumen del día sin violaciones axe", async ({ page }) => {
  await login(page, FAMILY_EMAIL, FAMILY_PASSWORD, /\/family$/);
  await page.goto("/family/daily-summary");
  await expectNoAxeViolations(page, "resumen del día /family/daily-summary");
});
