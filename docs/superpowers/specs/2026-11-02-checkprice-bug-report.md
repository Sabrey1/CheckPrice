# CheckPrice Bug Report (Spec) — 2026-11-02

Source of truth for the fix plan. Evidence gathered via live black-box testing of
`checkprice.sabrey.xyz` / `backendcheckprice.sabrey.xyz` and source review of
`F:\CheckPriceVue` (frontend `CheckPrice/`, backend `Backend/check_price/`).

**Scope decision (user):** full repair of broken list pages · test-only, NO deploy ·
native execution in-session.

## Bugs to fix

### B1 — No server-side authorization (CRITICAL)
`requireRole` exists (`src/middleware/auth.ts:42`) but is used nowhere. All mutation
routes (`POST/PUT/DELETE` in `users.ts`, `role.ts`, `branch.ts`, `category.ts`,
`product.ts`) accept any authenticated JWT. Frontend gates UI only via
`role_name !== 'admin'`. Any logged-in non-admin can promote self, delete users,
read all user emails/phones.
**Fix:** `requireRole('admin')` on every mutation route. GET routes stay open to
all authenticated users.

### B2 — Mass assignment (CRITICAL)
`users.ts:44` `.values({...body, password})`, `users.ts:62` `.set(body)`, and
`.values(body)` / `.set(body)` in `role.ts`, `branch.ts`, `category.ts`,
`product.ts` — client controls every column (`role_id`, `branch_id`, `id`, …).
**Fix:** strict zod validation (zod v4 already a dependency) of every mutation body;
reject unknown keys; shared `readValidatedBody` helper.

### B3 — Password hash disclosure (CRITICAL)
`users.ts:27-37` `GET /api/user/:id` returns the raw row including `password`.
GET-all (line 18) already strips it — GET-by-id forgot.
**Fix:** same destructure-strip as GET-all.

### B4 — Login rate limiter not enforcing in production (HIGH)
Live test 2026-11-02: 15 rapid failed logins → all 401, zero 429. Their own
`RATE_LIMITER_TROUBLESHOOTING.md` documents the same failure ("❌ Rate limiter not
triggering"). `test_permanent_ban.sh` expects 429 at attempt 6.
Local experiment refuted middleware path-matching as a cause (Hono `app.use('/api/*')`
and sub-app `login.use('*')` both match `POST /api/login`). Remaining: stale
deployment or non-enforcing Cloudflare `ratelimits` binding.
**Fix (their doc's plan B):** KV-based counting on the working `IP_BAN_LIST`
namespace for the login limiter; remove `LOGIN_RATE_LIMIT` binding usage; keep the
permanent-ban logic; violation counted once per window (matches their script's
expected cadence: 5 attempts/window, ban after 5 violations).

### B5 — `patname` typo destroys login error message (HIGH)
`CheckPrice/services/axios.js:31` `window.location.patname !== '/login'` — property
doesn't exist → always true → every 401 forces `window.location.href='/login'`,
reloading the login page and wiping the "Invalid username or password" message.
**Fix:** `.pathname`.

### B6 — Post-login redirect dead code (MEDIUM)
`router.js:67` saves `query.redirect`; `Login.vue:84` hardcodes `router.push('/')`.
**Fix:** `resolveRedirect()` helper — allow only same-site relative paths
(`startsWith('/') && !startsWith('//')`), default `'/'`; unit-tested.

### B7 — Case-mismatched imports break Linux CI builds (MEDIUM)
`router.js:6` imports `@/Role/Rolelist.vue` (actual `RoleList.vue`); line 7 imports
`@/User/UserList.vue` (actual `Userlist.vue`). Works on Windows only.
**Fix:** align casing; add exact-case resolution test.

### B8 — User/Role/Branch pages: edit/delete completely broken (HIGH, user-visible)
`Userlist.vue`, `RoleList.vue`, `BranchList.vue` reference `userRole`,
`checkLoginAndEdit`, `checkLoginAndDelete`, `<RoleView>` — **none defined or
imported anywhere** (no auto-import plugin in `vite.config.js`; `useUser` exports
only `{user, getUser}`, `useRole` only `{role, getRole}`, `useBranch` only
`{branch, getBranch}`). Symptom: Edit/Delete buttons permanently disabled even for
admins; `RoleView` renders as an unknown element. The composables have no
update/delete functions at all. Live bundle analysis confirms the deployed build
compiles the same undefined `_ctx` references → bug is live.
**Fix (full repair):** derive `userRole` from stored `user.role_name`; implement
delete (PrimeVue `useConfirm` pattern from CategoryList) and inline edit dialogs
(CategoryList's inline Dialog pattern) in all three pages; add `updateX`/`deleteX`
to the composables; add a self-contained `RoleView` view-dialog (own trigger
button, prop `role`, skips `password`) so the existing `<RoleView :role="row">`
tags work without template changes.

### B9 — Two conflicting role sources (MEDIUM)
`useAuth.js:22` stores `role_id` in `localStorage.userRole`; components compare
against `'admin'` (a `role_name`); `CategoryList.vue:286` falls back to the
`role_id` value → admin treated as non-admin. `CategoryList.vue:356` reads
`localStorage.branch_id` which is never written anywhere.
**Fix:** store `role_name` in `userRole`; fix the branch_id fallback to read
`user.branch_id` from the stored user object.

### B10 — Missing HTTPS redirect, HSTS, security headers (MEDIUM, dashboard)
`http://` serves 200 with no redirect; no HSTS; no CSP / X-Frame-Options /
X-Content-Type-Options. **Not code-fixable here** — document dashboard steps.

### B11 — No robots.txt (LOW)
`public/` contains only `vite.svg`; Cloudflare's managed robots.txt gets the SPA
HTML appended → invalid file. **Fix:** add `public/robots.txt`.

### B12 — Cleanup (LOW)
20 native `alert()` calls (ProductList 16, CategoryList 1) vs. existing PrimeVue
toast; 5 `console.log` debug statements; `window.open(data:)` CSV fallback is
acceptable (has anchor-download primary path).

## Verified working (do not regress)
Drizzle parameterized queries (no SQLi, live-tested) · login input type validation ·
generic error messages · CORS locked to `https://checkprice.sabrey.xyz` ·
JWT HS256 verification · password hashing + rehash-on-login · no source maps ·
`{success, data, message}` response shape everywhere · Khmer UI strings.

## Payload contracts (must keep working — pinned from source)
- `POST /api/category` → `{name, branch_id, description?}` (`useCategory.js:67-74`)
- `PUT /api/category/:id` → `{name, description}` (`useCategory.js:93-99`)
- `POST /api/product` → `{name, sale_price, cost_price, description, category_id, created_at, branch_id}` (`ProductList.vue:577-585` + `useProduct.js:149-152`)
- `PUT /api/product/:id` → same minus `branch_id` (`ProductList.vue:591-594`)
- Category/product descriptions may be `null` (loaded from DB into edit forms).

## DB columns (drizzle schemas, `src/db/schema/`)
- `users`: id✓, role_id!, branch_id!, username!, password!, full_name, phone, email, active, created_at
- `roles`: id✓, name!, branch_id, created_at
- `branchs`: id✓, name!, address!, phone!, status!, created_at
- `categories`: id✓, name!, branch_id, description, created_at
- `products`: id✓, category_id!, branch_id!, name!, cost_price, sale_price, description, image, created_at
  (! = notNull, ✓ = autoIncrement PK)
