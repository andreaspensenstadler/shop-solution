# admin-identity

Scope: Accounts, authentication, roles and permissions, and the staff back office. Products and offers belong to Marketplace; back-office product and moderation screens use Marketplace's interface.

Status: Better Auth foundation is wired through src/server/auth.ts, src/server/db.ts and /api/auth/[...all]. Read docs/tech-stack.md for the handoff. The server-side permission check, the first permission catalogue, `/login`, `/signup` and sign-out are in place. Email verification, password reset, granting roles to users, SSO and 2FA follow.

Read ../../../docs/architecture.md and ../../../docs/coding-conventions.md.

See the [shared authentication guide](../../../docs/authentication.md) for the proposed Better Auth setup, permission contract, and migration plan for external Identity consumers.

## Folder responsibilities

- components: feature UI.
- hooks: client React hooks, only when needed.
- server/actions: thin server entry points; authenticate, authorize and validate input.
- server/services: business rules and workflows.
- server/queries: read use cases; use repositories where useful.
- server/repositories: feature-owned persistence access.
- schemas: Zod input validation.
- types: feature-specific types.
- utils: pure helpers.
- tests: meaningful feature tests.

## Integration contract

Consumers import `index.ts` (client-safe types and `shopPermissions`) or `server/index.ts` (server only).

| Operation                                  | Result                                                                                                               | Use                                                                                |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `readShopActor(headers)`                   | `authenticated` with `{ userId, emailVerified }`, `anonymous` (missing, expired or revoked session) or `unavailable` | Who is signed in. Never returns the session token.                                 |
| `checkShopPermission(headers, permission)` | `allowed` with the actor, `unauthenticated`, `forbidden` or `unavailable`                                            | Server-side check before a protected page, action or API. Map to 401, 403 and 503. |

```ts
import { headers } from "next/headers";
import { checkShopPermission } from "@/features/admin-identity/server";

const result = await checkShopPermission(await headers(), "offers:approve");
if (result.kind !== "allowed") return deny(result.kind);
```

Rules: check permissions, never role names. The session is re-read on every call without the cookie cache, so a revoked session or a removed role takes effect on the next request. The user ID comes only from the session. An unknown permission name is `forbidden`. Resource rules (own seller via `SellerMember`, own order via `Customer`) stay in the calling feature.

### Sign-in, sign-up and sign-out

| Route or export                   | Behaviour                                                                                                                                                                                                                                                                                |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/login`                          | Email and password through Better Auth. A wrong email or password shows one message on the form and does not redirect. A signed-in visitor sees "Continue" and "Sign out" instead of the form.                                                                                           |
| `/signup`                         | Name, email and password (8 to 128 characters). Signs the new user in. Shows the same message whether or not the email is already registered.                                                                                                                                            |
| `?next=` on both pages            | Return path after success. Only internal paths are used (`safeReturnPath`); absolute URLs, `//host`, `\host`, control characters and anything else fall back to `/`.                                                                                                                     |
| `SignOutButton` (from `index.ts`) | Client component. Ends the Better Auth session, opens `redirectTo` (internal path, default `/`) and refreshes server data. Accepts the shared `Button` props (`variant`, `size`, `className`, children).                                                                                 |
| `AccountNav` (from `index.ts`)    | Client component for page headers: "Sign in" (to `/login?next=<current page>`) for visitors, `SignOutButton` for signed-in users. Reads the session in the browser so pages stay static; display only. Pass it as `<ProjectHeader account={<AccountNav />} />`. Used on `/` and `/docs`. |
| `safeReturnPath(value, fallback)` | Pure helper (from `index.ts`) for features that build their own redirect.                                                                                                                                                                                                                |
| `withReturnPath(href, path)`      | Pure helper (from `index.ts`): `/login` or `/signup` link that keeps a validated return path.                                                                                                                                                                                            |

Link to sign-in from another feature and come back afterwards:

```tsx
import Link from "next/link";
import { SignOutButton, withReturnPath } from "@/features/admin-identity";

<Link href={withReturnPath("/login", "/cart")}>Sign in</Link>; // /login?next=%2Fcart
<SignOutButton variant="ghost" size="sm" />;
```

A protected page sends anonymous visitors to `/login?next=<its own path>` and still checks `readShopActor` or `checkShopPermission` on the server; the link is navigation, not authorization.

Limitations: the signup form hides whether an email exists, but Better Auth's `/api/auth/sign-up/email` still answers `422 USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL` for a known email. Hiding it at the API needs `requireEmailVerification` or `autoSignIn: false`, which comes with the email-verification work. Email verification and password reset are not built yet.

### Permission catalogue

Migration `20261129120000_admin_identity_permission_catalog` inserts these rows; [`types/shop-permission.ts`](types/shop-permission.ts) lists the same names and a test keeps both in sync. New permissions need a new migration and Admin & Identity review.

| Role            | Permissions                                                                             |
| --------------- | --------------------------------------------------------------------------------------- |
| `admin`         | `users:read`, `roles:read`, `roles:assign`                                              |
| `auditor`       | `users:read`, `roles:read`                                                              |
| `moderator`     | `offers:approve`, `offers:block`, `sellers:verify`, `sellers:suspend`, `products:write` |
| `support_agent` | `customers:read`, `customer_notes:write`                                                |

Seller access is not a role: it comes from `SellerMember`. Logistics and Marketing permissions are added once their names are agreed.

### External Identity adapter (transition)

`readIdentitySession(request)` and `checkIdentityPermission(request, permission)` forward only the external `erp_access_token` cookie to `ADMIN_IDENTITY_API_URL` (`GET /auth/session`, `GET /auth/check`). They stay until each consumer has switched to `checkShopPermission`.

## Verification

`pnpm test` runs `tests/shop-actor.test.ts` (anonymous, revoked session, no grant, grant, removed grant, forged user ID, unknown permission, store failure), `tests/permission-catalog.test.ts`, `tests/safe-return-path.test.ts` (allowed paths and open-redirect attempts) and `tests/submit-credentials.test.ts` (form outcomes: redirect, wrong password, generic duplicate-signup message, field validation, rate limit, outage). Apply the migration to a disposable database with `pnpm db:deploy`.

## Ownership

The matching class team owns this area. GitHub handles and reviewers will be assigned after class agreement.

## Local moderation demo

Start the separate Admin & Identity service before opening its [Admin panel](http://localhost:8000/admin/) or [API explorer](http://localhost:8000/docs). These local addresses are for the Search integration demo. See the [moderation flow draft](../../../docs/search-recommendations/exercises/cross-module-flow/flow.md) and the [Search API contract](../../../docs/search-recommendations/API-CONTRACT.md) for the handoff.
