# CheckPrice Bug Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix all 12 bugs from the bug report — server-side authorization, validation, KV rate limiting, broken login flow, broken User/Role/Branch pages — verified by automated tests, without deploying.

**Architecture:** Backend (Hono/Workers) gains `requireRole('admin')` on mutations, strict zod body validation via a shared helper, and a KV-based login rate limiter replacing the non-enforcing Cloudflare binding. Frontend (Vue/Vite) gets the axios typo fix, a tested `resolveRedirect` helper, consistent `role_name` storage, and rebuilt edit/delete flows on the three broken list pages following the existing CategoryList pattern.

**Tech Stack:** Hono 4.12, Drizzle/D1, zod v4, vitest (new, backend only), Node 22 `node:test` (frontend, no new deps), Vue 3 + PrimeVue.

**Spec:** `docs/superpowers/specs/2026-11-02-checkprice-bug-report.md` (B1–B12, payload contracts, DB columns — read it first; this plan argues from it)

**Execution:** Native, in-session. **Deploy: NONE** — tests only; user deploys later.

## Global Constraints
- Do not deploy anything; do not run `wrangler deploy` or push anywhere.
- Repository has no git history — a task's checkpoint is its green test run, not a commit.
- Admin = JWT claim `role_name === 'admin'` (matches frontend's `'admin'` comparisons).
- Response shape `{success, data, message}` and all Khmer UI strings stay unchanged.
- Strict zod schemas must accept the exact payloads pinned in the spec's "Payload contracts" section — Task 2 tests assert those payloads succeed.
- Backend: `npm i -D vitest` is the only new dependency. Frontend: zero new dependencies (`node:test` built-in).
- zod is v4 — use `z.strictObject({...})` (or verify `.strict()` works; TDD will tell).
- GET routes remain open to every authenticated user; only mutations become admin-only.

## Review Focus
1. **A strict schema rejects a payload the current frontend really sends** (category `description: null`, product update without `branch_id`, `created_at` present) — breaks working flows. → Task 2 tests submit the exact spec payloads and expect 200 with the D1 mock.
2. **A non-admin loses a mutation the UI already allows** — verified UI allows only admin mutations; → Task 2 tests assert non-admin gets 403 on every mutation route AND non-admin GET still 200.
3. **Rate limiter bans too fast (shared office NAT) or never** — → Task 3 tests: 5 pass / 6th 429 / exactly 1 violation per window / window expiry resets / ban only at violation 5 / missing binding 500.
4. **`resolveRedirect` opens an open redirect** (`//evil.com`, `https://evil.com`, `javascript:`) — → Task 4 unit tests cover each.
5. **List-page repair reintroduces undefined template refs** (the original bug) — → Task 7 static tests assert each page *defines* `userRole`, `checkLoginAndEdit`, `checkLoginAndDelete`, imports `RoleView`; `npm run build` must pass.

---

### Task 1: Backend test infra + users.ts hardening (B1 partial, B2, B3)

**Files:**
- Modify: `Backend/check_price/package.json` (add `"test": "vitest run"`, devDep `vitest`)
- Create: `Backend/check_price/test/helpers.ts`
- Create: `Backend/check_price/test/users.test.ts`
- Modify: `Backend/check_price/src/routes/users.ts`
- Reuse: `src/middleware/auth.ts` → `requireRole(...roles)`

**Interfaces:**
- Produces (used by Tasks 2–3):
  - `makeEnv(overrides?)` → `{JWT_SECRET: 'test-secret', DB: mockD1(), IP_BAN_LIST: memoryKV(), ...overrides}` as Hono `app.request` 3rd arg
  - `memoryKV()` → in-memory `{get(key), put(key,value,opts?)}` (also stores TTLs/opaque)
  - `mockD1(rows?)` → object with `prepare(sql)` returning `{bind(...){return this}, all: async()=>({results: rows ?? []}), run: async()=>({results: []}), first: async()=>null}`
  - `tokenFor({role_name})` → `sign({sub:'1', role_id:1, branch_id:1, role_name, exp: now+3600}, 'test-secret', 'HS256')`
  - `adminToken`, `userToken` constants
- Produces (Task 8): `createUserSchema`, `updateUserSchema` exported from `src/routes/users.ts` — strictObject:
  - create: `username: z.string().min(1).max(100)`, `password: z.string().min(1).max(100)`, `role_id: z.number().int()`, `branch_id: z.number().int()`, `full_name/phone/email/active: z.string().max(200).nullable().optional()`, `created_at: z.number().optional()`
  - update: same fields, all `optional()`/`nullable()`, **no** `username`, **no** `password` required (password optional min 1)

- [ ] **Step 1: Add vitest**
  Run: `cd F:\CheckPriceVue\Backend\check_price && npm i -D vitest` — then add `"test": "vitest run"` to package.json scripts.
  (If registry unreachable, stop and report — do not switch frameworks silently.)

- [ ] **Step 2: Write failing tests** `test/users.test.ts` (import `RouterUser` from `../src/routes/users.ts`, `app.request(path, init, env)` with a bare `new Hono<AppEnv>().route('/api/user', RouterUser)`):
  1. `PUT /api/user/1` + `userToken` + `{full_name:'x'}` → expect **403**
  2. `POST /api/user` + `userToken` + valid body → expect **403**
  3. `DELETE /api/user/1` + `userToken` → expect **403**
  4. `GET /api/user/1` + `adminToken`, mockD1 row = `{id:1, username:'a', password:'$2b$hash', email:'e@x.com'}` → expect **200** and `data[0]` has **no `password` key** (fails today: hash present)
  5. `POST /api/user` + `adminToken` + `{username:'a'}` (missing password/role_id/branch_id) → expect **400**
  6. `POST /api/user` + `adminToken` + valid body + extra `{evil:1}` → expect **400** (strict rejection)
  7. `GET /api/user` (list) + `userToken` → expect **200** (GET stays open)

- [ ] **Step 3: Run tests, confirm they fail** — `npm test` → 403s and 400s fail, password test fails (hash leaked), GET-open passes. Expected: several failing, none erroring on imports.

- [ ] **Step 4: Implement in `src/routes/users.ts`**
  - `createUserSchema` / `updateUserSchema` as pinned above (`z.strictObject`).
  - Shared helper: create `src/lib/validate.ts` exporting `readValidatedBody(c, schema)` → try `c.req.json()` (catch → `{success:false,message:'Invalid JSON format'}` 400), `schema.safeParse` (fail → 400 with `message: 'Invalid input'`), returns parsed data. (Tasks 2 reuses this — keep signature exact.)
  - `RouterUser.post('/', requireRole('admin'), ...)`, `.put('/:id', requireRole('admin'), ...)`, `.delete('/:id', requireRole('admin'), ...)` — GETs untouched.
  - POST: `readValidatedBody` then insert validated fields only + `password: await hashPassword(...)`.
  - PUT: `readValidatedBody(updateUserSchema)`; if `password` present hash it; `.set(fields)`.
  - GET `/:id`: strip like GET-all: `data.map(({password: _p, ...u}) => u)`.

- [ ] **Step 5: Run tests, confirm all pass** — `npm test` → all Task 1 tests green (existing files unaffected — suite currently has no other tests).

---

### Task 2: Admin gating + strict validation on role/branch/category/product (B1, B2)

**Files:**
- Create: `Backend/check_price/test/admin-gating.test.ts`
- Modify: `src/routes/role.ts`, `src/routes/branch.ts`, `src/routes/category.ts`, `src/routes/product.ts`

**Interfaces:**
- Consumes: `requireRole` (`src/middleware/auth.ts`), `readValidatedBody` (`src/lib/validate.ts`), `makeEnv/mockD1/adminToken/userToken` (Task 1)
- Produces: none later tasks need.

**Schemas (strictObject; `nullable().optional()` on every DB-nullable column):**
- role: create `{name: z.string().min(1).max(100), branch_id: z.number().int().nullable().optional()}`; update = same, all optional
- branch: create `{name, address, phone, status: z.string().min(1).max(200)}` (each `.min(1)`; name max 100, address max 300, phone max 30, status max 50); update = all optional
- category: create `{name: min1 max100, branch_id: z.number().int().nullable().optional(), description: z.string().max(1000).nullable().optional()}`; update `{name?, description?}` optional
- product: create `{name: min1 max200, sale_price/cost_price: z.string().max(50).nullable().optional(), description: z.string().max(1000).nullable().optional(), category_id: z.number().int(), branch_id: z.number().int(), created_at: z.number().optional()}`; update = all optional (no `branch_id` requirement — frontend omits it on update)

- [ ] **Step 1: Write failing tests** (`test/admin-gating.test.ts`, one bare Hono app per router, same helpers):
  For **each** of role/branch/category/product:
  - `POST` + `userToken` + valid body → **403**
  - `PUT /:id` + `userToken` → **403**
  - `DELETE /:id` + `userToken` → **403**
  - `GET /` + `userToken` → **200** (still open)
  - `POST` + `adminToken` + **spec payload verbatim** (category `{name:'x', branch_id:1, description:'d'}`; product `{name:'p', sale_price:'1', cost_price:'2', description:null, category_id:1, created_at:1717171717171, branch_id:1}`) → **200** ← pins Review Focus #1
  - `POST` + `adminToken` + valid body + extra key `{evil:1}` → **400**
  - category `PUT` + `adminToken` + `{name:'x', description:null}` → **200** (null description pin)

- [ ] **Step 2: Run, confirm failures** — expect: 403 tests fail (currently 200 via mockD1), 400 tests fail, GET tests pass.

- [ ] **Step 3: Implement** — in each router: attach `requireRole('admin')` to every `.post/.put/.delete` handler; replace raw `await c.req.json()` + `.values(body)`/`.set(body)` with `readValidatedBody(c, Schema)` + `.values(data)`/`.set(data)` (category import route `POST /import` gets `requireRole('admin')` only — multipart, no JSON schema; product `POST /import` likewise; GET export/template stay open).

- [ ] **Step 4: Run, confirm all pass** — `npm test` (Tasks 1+2 green).

---

### Task 3: KV-based login rate limiter (B4)

**Files:**
- Modify: `Backend/check_price/src/middleware/rate-limit.ts` (replace `loginRateLimiter` internals only; keep `apiIpRateLimiter`/`apiRateLimiter`/`trackViolation`/`checkPermanentBan` as-is)
- Modify: `Backend/check_price/wrangler.jsonc` (remove the `LOGIN_RATE_LIMIT` entry from `ratelimits`)
- Modify: `Backend/check_price/RATE_LIMITER_TROUBLESHOOTING.md` (add "Resolved 2026-11-02: login limiting now KV-based, binding no longer used")
- Create: `Backend/check_price/test/rate-limit.test.ts`

**Interfaces:**
- Consumes: `memoryKV` (Task 1), `checkPermanentBan`/`trackViolation` (existing)
- KV keys added: `rl:ip:{ip}`, `rl:user:{username}` → JSON `{count, resetAt, penalized}` with `expirationTtl` ≥ 60
- Behavior: window 60s, limit 5 per key; on limit exceeded → 429 `{success:false,message:'Too many login attempts. Please try again later.'}` + `Retry-After: 60`; `trackViolation` called **once per window** (only when entry's `penalized` flips false→true); both IP and username keys checked (either failing → 429); missing `IP_BAN_LIST` → 500 fail-closed; permanent ban → 403 (existing message)

- [ ] **Step 1: Write failing tests** (`test/rate-limit.test.ts`; mount `loginRateLimiter` on a bare app with `env.IP_BAN_LIST = memoryKV()`; `vi.useFakeTimers()` / `vi.setSystemTime` for window expiry):
  1. 5 sequential requests → all reach `next()` (no 429)
  2. 6th request → **429**, `Retry-After: 60`
  3. requests 7–15 → 429, but KV shows **exactly one** violation entry (`violations:{ip}` count 1)
  4. same username from a second IP: 6th attempt on user key → **429** (per-user counting)
  5. advance clock 61s → next request passes (window reset, `count` restarted)
  6. pre-seed `ban:{ip}` = `{permanent:true,...}` → **403** before any counting
  7. env without `IP_BAN_LIST` → **500** (fail closed)

- [ ] **Step 2: Run, confirm failures** — today's binding-based code ignores KV → tests 1–5,7 fail differently (test 1 likely passes accidentally; assert on KV side-effects too so it fails).

- [ ] **Step 3: Implement** — new `loginRateLimiter`: keep `checkPermanentBan` first; require `IP_BAN_LIST` (500 if missing); read username from JSON body (existing try/catch); build both keys; for each: read entry → if `now < resetAt && count >= 5` → (if `!penalized` → `trackViolation` + set `penalized:true` + put) → 429; if window expired or absent → `{count:1, resetAt: now+60, penalized:false}` + put with `expirationTtl: 60+60`; else increment + put (preserve `penalized`); then `next()`. Remove `c.env.LOGIN_RATE_LIMIT` usage. Keep function name/export so `routes/auth.ts` needs no change.

- [ ] **Step 4: Run, confirm all pass** — `npm test` (Tasks 1–3 green); update wrangler.jsonc + troubleshooting doc.

---

### Task 4: Login flow fixes — axios typo + redirect helper (B5, B6)

**Files:**
- Create: `CheckPrice/src/utils/redirect.js` → `export function resolveRedirect(target)`
- Modify: `CheckPrice/services/axios.js:31` (`.patname` → `.pathname`)
- Modify: `CheckPrice/src/Auth/Login.vue` (use `resolveRedirect(route.query.redirect)` for the success navigation; add `useRoute`)
- Create: `CheckPrice/tests/redirect.test.mjs`, `CheckPrice/tests/axios-regression.test.mjs`
- Modify: `CheckPrice/package.json` → `"test": "node --test tests/"`

**Interfaces:**
- `resolveRedirect(target: unknown) → string`: returns `target` only if it is a string starting with `/` and not `//` and not `/\` ; otherwise `'/'`.

- [ ] **Step 1: Write failing tests** (`node --test`):
  - `resolveRedirect('/category')` → `'/category'`; `'/login?x=1'` → same; `undefined`/`null`/`42`/`{}` → `'/'`
  - `resolveRedirect('//evil.com')` → `'/'`; `'https://evil.com'` → `'/'`; `'\\evil.com'`/`'/\\evil.com'` → `'/'`; `'javascript:alert(1)'` → `'/'`
  - regression: read `services/axios.js` → contains `pathname` and **not** `patname` (fails today)

- [ ] **Step 2: Run, confirm failures** — `cd CheckPrice && npm test` → helper missing + patname test fails.

- [ ] **Step 3: Implement** — helper as specified; axios line 31 → `window.location.pathname !== '/login'`; Login.vue success path → `await router.push(resolveRedirect(route.query.redirect))`.

- [ ] **Step 4: Run, confirm all pass** — `npm test` green.

---

### Task 5: Router import casing + portability test (B7)

**Files:**
- Modify: `CheckPrice/src/routes/router.js:6-7` (`@/Role/Rolelist.vue` → `@/Role/RoleList.vue`; `@/User/UserList.vue` → `@/User/Userlist.vue`)
- Create: `CheckPrice/tests/import-casing.test.mjs`

**Interfaces:**
- Test: parse every `from '@/...'` specifier in `router.js`; for `.vue`/`.js` paths resolve against `src/` and assert the **exact-case** path exists (walk directories with `readdirSync`, compare names byte-for-byte).

- [ ] **Step 1: Write failing test** — expect FAIL listing `Rolelist.vue` and `UserList.vue` mismatches.
- [ ] **Step 2: Run, confirm failure** — `npm test`.
- [ ] **Step 3: Fix the two import specifiers.**
- [ ] **Step 4: Run, confirm pass** — `npm test` green (Tasks 4–5).

---

### Task 6: Unify role storage (B9)

**Files:**
- Modify: `CheckPrice/src/composable/useAuth.js:22,24` (`setUser`: store `role_name`)
- Modify: `CheckPrice/src/Category/CategoryList.vue:356` (replace `localStorage.getItem('branch_id')` with `JSON.parse(localStorage.getItem('user'))?.branch_id ?? null`)
- Create: `CheckPrice/tests/role-storage.test.mjs`

**Interfaces:**
- `setUser(user, token)` now stores `localStorage.userRole = String(user.role_name ?? '')` and `userRole.value` likewise. Consumers (`sidebar`, `CategoryList`, `ProductList`, `useCategory`) already read `role_name` or compare to `'admin'` — no other file reads `userRole` as an id (verified by grep: only `'admin'` comparisons and truthiness).

- [ ] **Step 1: Write failing test** — assert `useAuth.js` source: assigns `role_name` to `userRole` storage and does **not** contain `String(user.role_id)`.
- [ ] **Step 2: Run, confirm failure** → **Step 3: Implement both edits** → **Step 4: `npm test` green.**

---

### Task 7: List pages repair part 1 — gating, delete, view dialog (B8 core)

**Files:**
- Modify: `CheckPrice/src/composable/useUser.js`, `useRole.js`, `useBranch.js` — each gains `deleteX(id)` → `axios.delete('api/{user|role|branch}/' + id)`, on success re-fetch list, return `res.data`
- Create: `CheckPrice/src/Role/RoleView.vue` — self-contained view dialog: prop `role: Object`; renders an eye-icon `Button` (label `មើល`) that opens a PrimeVue `Dialog` showing row key/values **excluding `password`** (Khmer labels for known keys: name/username/full_name/phone/email/address/status/branch_id/role_id/id/created_at; generic fallback for others); mirrors `CategoryView.vue`'s Dialog usage but owns its own visibility (existing call sites pass only `:role`).
- Modify: `CheckPrice/src/User/Userlist.vue`, `src/Role/RoleList.vue`, `src/Branch/BranchList.vue`:
  - `const userRole = ref('')`; on mounted set from `JSON.parse(localStorage.getItem('user'))?.role_name || ''`
  - `checkLoginAndEdit(row)` → store row in local `editing` ref + open inline edit dialog placeholder field (fully wired in Task 8 — for this task it may open the Task 8 dialog if already present; otherwise defined and referenced so no undefined refs remain)
  - `checkLoginAndDelete(row)` → `useConfirm().require({message:'តើអ្នកពិតជាចង់លុប "...មែនទេ?', header:'បញ្ជាក់ការលុប', acceptLabel:'លុប', rejectLabel:'បោះបង់', accept: async () => { await deleteX(row.id); toast success }})` — CategoryList's confirm pattern, Khmer strings kept
  - keep existing `<RoleView :role="slotProps.data" />` tags (now resolvable)
- Create: `CheckPrice/tests/list-pages.test.mjs`

**Interfaces:**
- Consumes: `useConfirm` from `primevue/useconfirm`, `useToast` from `primevue/toastservice`/`usetoast` (already app-installed, `main.js:35-36`)
- Produces (Task 8): each page exports/holds `editing` ref + `openEdit(row)` structure the edit dialog binds to.

- [ ] **Step 1: Write failing static test** — for each of the three `.vue` files assert script contains: `userRole` definition (`userRole = ref`), `checkLoginAndEdit` definition, `checkLoginAndDelete` definition, and `import RoleView from`; assert `src/Role/RoleView.vue` exists and does not render the `password` field.
- [ ] **Step 2: Run, confirm failure** (currently all missing).
- [ ] **Step 3: Implement** composables' `deleteX`, `RoleView.vue`, and the three pages' gating + confirm-delete wiring.
- [ ] **Step 4: `npm test` green** — and `npm run build` succeeds (catches unresolved imports).

---

### Task 8: List pages repair part 2 — inline edit dialogs (B8 edit)

**Files:**
- Modify: `useUser.js` (+`updateUser(id, patch)` → `axios.put('api/user/'+id, patch)`), `useRole.js` (+`updateRole`), `useBranch.js` (+`updateBranch`)
- Modify: `Userlist.vue`, `RoleList.vue`, `BranchList.vue` — add CategoryList-style inline edit `<Dialog>`:
  - Role: field `name`
  - Branch: fields `name`, `address`, `phone`, `status`
  - User: fields `full_name`, `phone`, `email`, `role_id` (Select from `useRole().role`), `branch_id` (Select from `useBranch().branch`), `password` (Password, placeholder `ទុកទំនេរ មិនផ្លាស់ប្តូរ` — empty → omit key from payload); `username` shown read-only
  - Save button → `updateX(editing.id, payload)` → success toast + close + list refresh; error → toast error with `error?.response?.data?.message`
- Extend: `CheckPrice/tests/list-pages.test.mjs`

**Interfaces:**
- Payloads (align with backend strict schemas from Tasks 1–2): user update sends only changed/known keys, never `username`; role update `{name}`; branch update `{name,address,phone,status}`.

- [ ] **Step 1: Extend failing test** — each page must contain `update` wiring: `updateUser|updateRole|updateBranch` call and `v-model` on its dialog fields (static assertions: `editing` ref + `Dialog` present + composable update call).
- [ ] **Step 2: Run, confirm failure.**
- [ ] **Step 3: Implement** the three dialogs (fields as pinned; reuse CategoryList's Dialog/`Button`/`InputText` imports which `main.js` also registers globally).
- [ ] **Step 4: `npm test` green + `npm run build` succeeds.**

---

### Task 9: Cleanup — robots.txt, alerts→toasts, console.log (B11, B12)

**Files:**
- Create: `CheckPrice/public/robots.txt` → `User-agent: *\nAllow: /\n`
- Modify: `CheckPrice/src/Product/ProductList.vue` (16 `alert(` → `toast.add({severity:'success'|'error'|'warn', summary, detail: <same Khmer string>, life:3000})`; import `useToast` if absent; delete `console.log('Import result:', result)`), `src/Category/CategoryList.vue` (1 `alert(` at line 272 → toast, join multi-line summary with `' — '` instead of `\n`)
- Modify: `useCategory.js:20`, `useProduct.js:56,90`, `sidebar.vue:123` — delete debug `console.log` lines (keep `console.error`s)
- Create: `CheckPrice/tests/cleanup.test.mjs`

- [ ] **Step 1: Write failing test** — assert `public/robots.txt` exists; assert no `alert(` in `src/**/*.{vue,js}` (regex `(?<![.\w])alert\(` after stripping comments); assert no `console.log(` in the five listed files.
- [ ] **Step 2: Run, confirm failure.**
- [ ] **Step 3: Implement** all replacements (severity mapping: success paths → `'success'`, failure paths → `'error'`, permission warnings → `'warn'`; keep every Khmer string byte-identical inside `detail`).
- [ ] **Step 4: `npm test` green + `npm run build` succeeds.**

---

### Task 10: Final verification (no deploy)

- [ ] **Step 1: Backend suite** — `cd Backend/check_price && npm test` → all green; record count.
- [ ] **Step 2: Frontend suite** — `cd CheckPrice && npm test` → all green; record count.
- [ ] **Step 3: Frontend production build** — `npm run build` → succeeds (proves import casing + component resolution).
- [ ] **Step 4: No-deploy confirmation** — no `wrangler deploy`, no git push, no Vercel/CF commands run.
- [ ] **Step 5: Deliver to user** — summary of changed files; deploy commands for THEM to run later:
  - backend: `cd Backend/check_price && npm run deploy`
  - frontend: their existing process (Vercel/CF Pages — ask if unclear)
  - post-deploy live check: `bash test_permanent_ban.sh` (expect 429 at attempt 6)
  - manual QA checklist: wrong password → error message stays visible (B5); `/login?redirect=/category` after login lands on `/category` (B6); User/Role/Branch pages → admin sees enabled edit/delete, dialogs save, non-admin sees disabled (B8); Cloudflare dashboard → follow `docs/security/cloudflare-hardening.md` for Always-HTTPS + HSTS + CSP/XFO/XCTO (B10).
