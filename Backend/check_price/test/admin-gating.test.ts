import { describe, expect, it } from "vitest";
import { Hono } from "hono";
import { RouterRole } from "../src/routes/role";
import { Routerbranch } from "../src/routes/branch";
import { Routercategory } from "../src/routes/category";
import { Routerproduct } from "../src/routes/product";
import { authMiddleware, type AppEnv } from "../src/middleware/auth";
import { makeEnv, tokenFor } from "./helpers";

const adminToken = await tokenFor({ role_name: "admin" });
const userToken = await tokenFor({ role_name: "user" });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mount(path: string, router: any) {
  return new Hono<AppEnv>().use("*", authMiddleware).route(path, router);
}

function call(
  app: Hono<AppEnv>,
  path: string,
  opts: {
    method?: "GET" | "POST" | "PUT" | "DELETE";
    token?: string;
    body?: unknown;
  } = {}
) {
  const { method = "GET", token, body } = opts;
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  return app.request(
    path,
    {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    },
    makeEnv()
  );
}

const modules: Array<{
  name: string;
  base: string;
  router: unknown;
  validCreate: Record<string, unknown>;
}> = [
  {
    name: "role",
    base: "/api/role",
    router: RouterRole,
    validCreate: { name: "r1" },
  },
  {
    name: "branch",
    base: "/api/branch",
    router: Routerbranch,
    validCreate: { name: "b1", address: "addr", phone: "012345678", status: "active" },
  },
  {
    name: "category",
    base: "/api/category",
    router: Routercategory,
    validCreate: { name: "x", branch_id: 1, description: "d" },
  },
  {
    name: "product",
    base: "/api/product",
    router: Routerproduct,
    validCreate: {
      name: "p",
      sale_price: "1",
      cost_price: "2",
      description: null,
      category_id: 1,
      created_at: 1717171717171,
      branch_id: 1,
    },
  },
];

for (const mod of modules) {
  describe(`${mod.name} route authorization (B1)`, () => {
    const app = () => mount(mod.base, mod.router);

    it("rejects POST from non-admin with 403", async () => {
      const res = await call(app(), mod.base, {
        method: "POST",
        token: userToken,
        body: mod.validCreate,
      });
      expect(res.status).toBe(403);
    });

    it("rejects PUT from non-admin with 403", async () => {
      const res = await call(app(), `${mod.base}/1`, {
        method: "PUT",
        token: userToken,
        body: { name: "x" },
      });
      expect(res.status).toBe(403);
    });

    it("rejects DELETE from non-admin with 403", async () => {
      const res = await call(app(), `${mod.base}/1`, {
        method: "DELETE",
        token: userToken,
      });
      expect(res.status).toBe(403);
    });

    it("keeps GET list open to any authenticated user", async () => {
      const res = await call(app(), mod.base, { token: userToken });
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
    });
  });

  describe(`${mod.name} route validation (B2)`, () => {
    const app = () => mount(mod.base, mod.router);

    it("accepts the exact frontend create payload as admin", async () => {
      const res = await call(app(), mod.base, {
        method: "POST",
        token: adminToken,
        body: mod.validCreate,
      });
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
    });

    it("rejects unknown extra keys with 400 (strict)", async () => {
      const res = await call(app(), mod.base, {
        method: "POST",
        token: adminToken,
        body: { ...mod.validCreate, evil: 1 },
      });
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.message).toBeTruthy();
    });
  });
}

describe("category update payload pin", () => {
  it("accepts {name, description: null} from the edit form", async () => {
    const res = await call(mount("/api/category", Routercategory), "/api/category/1", {
      method: "PUT",
      token: adminToken,
      body: { name: "x", description: null },
    });
    expect(res.status).toBe(200);
  });
});

describe("product update payload pin", () => {
  it("accepts an update without branch_id (frontend omits it)", async () => {
    const res = await call(mount("/api/product", Routerproduct), "/api/product/1", {
      method: "PUT",
      token: adminToken,
      body: { name: "p2" },
    });
    expect(res.status).toBe(200);
  });

  it("rejects an update carrying branch_id (not part of the contract)", async () => {
    const res = await call(mount("/api/product", Routerproduct), "/api/product/1", {
      method: "PUT",
      token: adminToken,
      body: { name: "p2", branch_id: 2 },
    });
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.success).toBe(false);
  });
});

const imports: Array<{ name: string; base: string; router: unknown }> = [
  { name: "category", base: "/api/category", router: Routercategory },
  { name: "product", base: "/api/product", router: Routerproduct },
];

for (const mod of imports) {
  describe(`${mod.name} /import authorization (B1)`, () => {
    it("rejects non-admin with 403 before parsing the upload", async () => {
      const res = await call(mount(mod.base, mod.router), `${mod.base}/import`, {
        method: "POST",
        token: userToken,
      });
      expect(res.status).toBe(403);
    });

    it("lets an admin through the gate (missing file is a 400, not 403)", async () => {
      const res = await call(mount(mod.base, mod.router), `${mod.base}/import`, {
        method: "POST",
        token: adminToken,
      });
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.message).toBe("CSV file is required");
    });
  });
}
