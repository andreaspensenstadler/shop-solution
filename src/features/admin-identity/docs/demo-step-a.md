# Live demo: story step a (Admin & Identity)

Step a: **the user logs in once, centrally.** Every module accepts the session; nobody signs in a second time during the whole story. Admin & Identity presents this step and hands over to the next team in the same browser session.

## Start the demo in one command

Needs Docker Desktop (running), Node.js and Git Bash. From the repository root, in PowerShell or Git Bash:

```sh
bash scripts/identity-demo/run-demo.sh            # with a fresh build
bash scripts/identity-demo/run-demo.sh --no-build # reuse the last build
```

On Windows you can also double-click `scripts/identity-demo/run-demo.cmd`. Wait for nine `PASS` lines and `Ready.`; the browser opens `http://localhost:3100`. Keep the terminal open; `Ctrl+C` stops the app and removes the database. The first run on a computer takes 10–15 minutes (install and build), later runs about 3 minutes.

**Login for the whole story:** `demo@test.local`, password `DEMO_PASSWORD` in `scripts/identity-demo/.env.demo`.

The script:

1. creates `scripts/identity-demo/.env.demo` on its first run, with random passwords (ignored by Git; any passwords work, because the database is new on every run);
2. installs dependencies and Playwright's Chromium if missing;
3. starts a fresh PostgreSQL in Docker, applies all migrations, builds and starts the app with the [demo configuration](#demo-configuration), with `demo@test.local` added to every email list;
4. runs the identity reset, signs up `demo@test.local` and grants it every `<module>_staff` role in `/admin/users` (see [one account for the whole story](#if-the-class-wants-one-account-for-the-whole-story));
5. checks that Admin & Identity, Logistics, Marketing, Marketplace, CRM and Accounting accept the demo account and that the test customer has no staff permission.

If a check fails, do not demo live: show the fallback recording (team presentation repository, `presentations/session-08-step-a-fallback.webm`).

### Step a, live (about 2 minutes)

| #   | Do                                                | Say                                                  | Audience sees                          |
| --- | ------------------------------------------------- | ---------------------------------------------------- | -------------------------------------- |
| 1   | Open `/admin/users`                               | "I'm a visitor and want the back office."            | redirect to `/login?next=/admin/users` |
| 2   | Sign in as the demo account with a wrong password | "Wrong password first."                              | error, no session                      |
| 3   | Sign in with the right password                   | "One login, the only one in the whole story."        | back on `/admin/users`                 |
| 4   | Search the demo account                           | "This account holds the staff role of every module." | eight `<module>_staff` roles           |
| 5   | Open `/api/v1/identity/session`                   | "Every module checks this same session against us."  | user ID and email                      |
| 6   | Go to the start page                              | "Same browser, same session: over to step b."        | the shop, signed in                    |

Nobody signs out until step o. Every later step uses the same browser window.

## Demo configuration

Whoever starts the app for the class demo sets these variables. They make every module accept the Admin & Identity test accounts, including the modules that still decide by email list instead of permission names. Use a disposable or demo database: the reset rewrites the test accounts.

```sh
# Shared app
DATABASE_URL=<demo database>
BETTER_AUTH_URL=<app origin, e.g. http://localhost:3000>
BETTER_AUTH_SECRET=<random, at least 32 characters>

# Admin & Identity: reset and test accounts (test environments only)
ENABLE_TEST_RESET=true
IDENTITY_TEST_PASSWORD=<shared with the class privately, never committed>

# Modules that decide by email until they use permission names
LOGISTICS_STAFF_EMAILS=staff-logistics@test.local
MARKETING_AUTH_MODE=local
MARKETING_MANAGER_EMAILS=staff-marketing@test.local
MARKETPLACE_MODERATOR_EMAILS=staff-marketplace@test.local
ACCOUNTING_STAFF_EMAILS=staff-accounting@test.local
```

Start with `pnpm dev`, or `pnpm build` and then `next start` with `NODE_ENV=test`. With `NODE_ENV=production` the reset is always off. `MARKETING_AUTH_MODE=local` is needed because Marketing's default mode uses the legacy `erp_access_token` adapter, which needs the separate Identity service. `ACCOUNTING_STAFF_EMAILS` takes effect once Accounting's invoice pages are merged.

## Test accounts

All accounts use `IDENTITY_TEST_PASSWORD`. The reset (`POST /api/v1/identity/reset`) restores them.

| Account                                   | Role                           | Accepted by (verified 2026-11-30 on `main`, demo configuration)                     |
| ----------------------------------------- | ------------------------------ | ----------------------------------------------------------------------------------- |
| `customer@test.local`                     | none (customer record)         | every module as a signed-in customer; no staff permission                           |
| `staff-admin-identity@test.local`         | `admin_identity_staff`         | `/admin/users` (`roles:assign`)                                                     |
| `staff-marketplace@test.local`            | `marketplace_staff`            | Marketplace moderation (`GET /api/v1/marketplace/sellers` 200)                      |
| `staff-logistics@test.local`              | `logistics_staff`              | Logistics (`GET /api/v1/logistics/session` returns the user)                        |
| `staff-marketing@test.local`              | `marketing_staff`              | Marketing promotions (`GET /api/v1/marketing/promotions` 200)                       |
| `staff-crm@test.local`                    | `crm_staff`                    | `tickets:read`, `tickets:write`, `tickets:reply`, `customers:read`                  |
| `staff-accounting@test.local`             | `accounting_staff`             | `invoices:read`, `invoices:write`; Accounting's allowlist once its pages are merged |
| `staff-storefront@test.local`             | `storefront_staff`             | sign-in only: no permission names agreed yet                                        |
| `staff-search-recommendations@test.local` | `search_recommendations_staff` | sign-in only: no permission names agreed yet                                        |

Every other module's staff check answered 403 for these accounts, and the customer was refused every staff check.

## If the class wants one account for the whole story

The exercise says "one login at the start". If the class wants a single signed-in account for every actor (staff, seller, customer), no code change is needed:

1. Create the demo account on the shared `/signup` page, for example `demo@test.local`. The reset does not touch it, because it is not a test account.
2. Sign in as `staff-admin-identity@test.local`, open `/admin/users`, find the demo account and grant every `<module>_staff` role. Sign out.
3. Add the demo email to every list in the demo configuration (`LOGISTICS_STAFF_EMAILS`, `MARKETING_MANAGER_EMAILS`, `MARKETPLACE_MODERATOR_EMAILS`, `ACCOUNTING_STAFF_EMAILS`), separated by commas, and restart the app.
4. Every signed-in user may open a Marketplace shop, so the same account can also act as the seller in step d.

Use it only for the demo; grant and revoke are recorded in the audit log.

## Without the script

1. Start the app with the demo configuration above (`pnpm dev`, or a build started with `NODE_ENV=test`).
2. Reset: `curl -X POST <app>/api/v1/identity/reset` (or `pnpm identity:reset`).
3. Set up the demo account by hand as described above, or sign in per actor with the test accounts.
4. On stage, follow [step a, live](#step-a-live-about-2-minutes).

## Rehearsal checklist

- [ ] Presenter for step a agreed in class
- [ ] Story account agreed (test accounts per actor, or one demo account)
- [x] One-command setup (`scripts/identity-demo/run-demo.sh`), nine checks passing (2026-11-30)
- [x] Dry run from a reset on `main` with the demo configuration (2026-11-30)
- [x] Fallback recording made (2026-11-30)
- [ ] `IDENTITY_E2E=1 pnpm test:e2e identity-step-a` green against the demo app
