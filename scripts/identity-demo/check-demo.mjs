// Checks that every module accepts the demo account and that the test
// customer stays a customer. Prints one line per check; exits 1 on a failure.
const { BASE, IDENTITY_TEST_PASSWORD, DEMO_EMAIL, DEMO_PASSWORD } = process.env;

async function signIn(email, password) {
  const res = await fetch(`${BASE}/api/auth/sign-in/email`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: BASE },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(`sign-in failed for ${email}: ${res.status}`);
  return res.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
}
const get = async (path, cookie) => {
  const res = await fetch(BASE + path, { headers: { cookie } });
  return { status: res.status, body: await res.json().catch(() => null) };
};

const demo = await signIn(DEMO_EMAIL, DEMO_PASSWORD);
const customer = await signIn("customer@test.local", IDENTITY_TEST_PASSWORD);
const checks = [
  [
    "Admin & Identity session",
    async () => (await get("/api/v1/identity/session", demo)).status === 200,
  ],
  [
    "Admin & Identity back office (roles:assign)",
    async () =>
      (await get("/api/v1/identity/check?permission=roles:assign", demo))
        .status === 200,
  ],
  [
    "Logistics accepts the session",
    async () =>
      Boolean((await get("/api/v1/logistics/session", demo)).body?.user),
  ],
  [
    "Marketing promotions (manager)",
    async () =>
      (await get("/api/v1/marketing/promotions", demo)).status === 200,
  ],
  [
    "Marketplace moderation",
    async () => (await get("/api/v1/marketplace/sellers", demo)).status === 200,
  ],
  [
    "Marketplace offers:approve",
    async () =>
      (await get("/api/v1/identity/check?permission=offers:approve", demo))
        .status === 200,
  ],
  [
    "CRM tickets:reply",
    async () =>
      (await get("/api/v1/identity/check?permission=tickets:reply", demo))
        .status === 200,
  ],
  [
    "Accounting invoices:write",
    async () =>
      (await get("/api/v1/identity/check?permission=invoices:write", demo))
        .status === 200,
  ],
  [
    "Customer has no staff permission",
    async () =>
      (await get("/api/v1/identity/check?permission=roles:assign", customer))
        .status === 403,
  ],
];

let failed = 0;
for (const [name, run] of checks) {
  const ok = await run().catch(() => false);
  if (!ok) failed++;
  console.log(`   ${ok ? "PASS" : "FAIL"}  ${name}`);
}
if (failed) {
  console.log(
    `   ${failed} check(s) failed. Accounting's invoices:write needs migration 20261130190000_admin_identity_accounting_staff_invoices.`,
  );
  process.exit(1);
}
