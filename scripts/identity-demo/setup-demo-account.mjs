// Reset Admin & Identity, create the demo account and give it every module's
// staff role through the back office (/admin/users), signed in as
// staff-admin-identity@test.local. The browser session used here is thrown
// away, so the presenter still signs in only once, live, in step a.
import { chromium } from "@playwright/test";

const { BASE, IDENTITY_TEST_PASSWORD, DEMO_EMAIL, DEMO_PASSWORD } = process.env;

const roles = [
  "admin_identity_staff",
  "storefront_staff",
  "search_recommendations_staff",
  "marketplace_staff",
  "logistics_staff",
  "accounting_staff",
  "crm_staff",
  "marketing_staff",
];

const reset = await fetch(`${BASE}/api/v1/identity/reset`, { method: "POST" });
if (!reset.ok) throw new Error(`identity reset failed: ${reset.status}`);
console.log("   identity reset: test accounts restored");

const signup = await fetch(`${BASE}/api/auth/sign-up/email`, {
  method: "POST",
  headers: { "content-type": "application/json", origin: BASE },
  body: JSON.stringify({
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
    name: "Demo",
  }),
});
console.log(
  signup.ok
    ? `   ${DEMO_EMAIL} created`
    : `   ${DEMO_EMAIL} exists already (${signup.status})`,
);

const browser = await chromium.launch();
const page = await browser.newPage();
const form = page
  .locator("form")
  .filter({ has: page.getByRole("button", { name: /log ?in|sign in/i }) });
await page.goto(`${BASE}/login?next=%2Fadmin%2Fusers`);
await form.getByLabel(/email/i).fill("staff-admin-identity@test.local");
await form.getByLabel(/^password/i).fill(IDENTITY_TEST_PASSWORD);
await form.getByRole("button", { name: /log ?in|sign in/i }).click();
await page.waitForURL(/\/admin\/users/);

const search = `${BASE}/admin/users?q=${encodeURIComponent(DEMO_EMAIL)}`;
const select = page.getByLabel(`Role to grant to ${DEMO_EMAIL}`);
for (const role of roles) {
  await page.goto(search);
  const offered = await select
    .locator("option")
    .evaluateAll((os) => os.map((o) => o.value))
    .catch(() => []);
  if (!offered.includes(role)) continue; // already granted
  await select.selectOption(role);
  await page.getByRole("button", { name: "Grant role" }).click();
  await page
    .getByRole("status")
    .filter({ hasText: role })
    .waitFor({ timeout: 10000 })
    .catch(() => {});
}
await page.goto(search);
const held = await page
  .getByRole("list", { name: `Roles of ${DEMO_EMAIL}` })
  .innerText();
await browser.close();
const missing = roles.filter((r) => !held.includes(r));
if (missing.length) throw new Error(`roles not granted: ${missing.join(", ")}`);
console.log(`   ${DEMO_EMAIL} holds all ${roles.length} staff roles`);
