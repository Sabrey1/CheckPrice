import { sign } from "hono/jwt";

export const TEST_SECRET = "test-secret";

// In-memory KVNamespace stand-in: enough surface for get/put/delete/list.
// Stores raw string values; TTL options accepted and ignored (tests control time).
export function memoryKV() {
  const store = new Map<string, string>();
  return {
    store,
    async get(key: string) {
      return store.has(key) ? (store.get(key) as string) : null;
    },
    async put(key: string, value: string, _opts?: unknown) {
      store.set(key, value);
    },
    async delete(key: string) {
      store.delete(key);
    },
    async list() {
      return {
        keys: [...store.keys()].map((name) => ({ name })),
        list_complete: true,
        cacheTtl: 0,
      };
    },
  };
}

// Minimal D1Database stand-in: every prepared statement binds, then answers
// with the canned rows regardless of SQL. Drizzle's d1 driver maps SELECT and
// ... RETURNING results through stmt.raw() + positional index, so raw() must
// return each row as an array ordered by the column list in the SQL.
export function mockD1(rows: Record<string, unknown>[] = []) {
  return {
    prepare(sql: string) {
      const cols = sqlColumns(sql);
      const stmt = {
        bind(..._params: unknown[]) {
          return stmt;
        },
        async all() {
          return { results: rows, success: true, meta: {} };
        },
        async run() {
          return { results: [], success: true, meta: {} };
        },
        async first() {
          return rows[0] ?? null;
        },
        async raw() {
          return rows.map((row) => cols.map((col) => row[col]));
        },
      };
      return stmt;
    },
  };
}

// Ordered column names from `select ... from` or a trailing `returning ...`
// clause (drizzle emits bare or table-qualified quoted identifiers).
function sqlColumns(sql: string): string[] {
  const clause =
    /returning\s+([\s\S]+)$/i.exec(sql)?.[1] ??
    /^select\s+([\s\S]+?)\s+from\s/i.exec(sql)?.[1];
  if (!clause) return [];
  return clause
    .split(",")
    .map((part) => /"([^"]+)"\s*$/.exec(part.trim())?.[1])
    .filter((col): col is string => col !== undefined);
}

// Env for app.request(path, init, env). Overrides win, so a test can swap DB rows.
export function makeEnv(overrides: Record<string, unknown> = {}) {
  return {
    JWT_SECRET: TEST_SECRET,
    DB: mockD1(),
    IP_BAN_LIST: memoryKV(),
    ...overrides,
  };
}

// Signed HS256 token matching authMiddleware's verify(token, JWT_SECRET, "HS256").
export async function tokenFor(claims: {
  role_name: string;
  sub?: string;
  role_id?: number;
  branch_id?: number;
}) {
  return sign(
    {
      sub: claims.sub ?? "1",
      role_id: claims.role_id ?? 1,
      branch_id: claims.branch_id ?? 1,
      role_name: claims.role_name,
      exp: Math.floor(Date.now() / 1000) + 3600,
    },
    TEST_SECRET,
    "HS256"
  );
}
