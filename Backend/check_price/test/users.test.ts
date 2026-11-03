import { describe, expect, it } from "vitest";
import { Hono } from "hono";
import { RouterUser } from "../src/routes/users";
import { authMiddleware, type AppEnv } from "../src/middleware/auth";
import { makeEnv, mockD1, tokenFor } from "./helpers";

const app = new Hono<AppEnv>().use("*", authMiddleware).route("/api/user", RouterUser);
const adminToken = await tokenFor({ role_name: "admin" });
const userToken = await tokenFor({ role_name: "user" });

function call(
  path: string,
  opts: {
    method?: "GET" | "POST" | "PUT" | "DELETE";
    token?: string;
    body?: unknown;
    env?: ReturnType<typeof makeEnv>;
  } = {}
) {
  const { method = "GET", token, body, env = makeEnv() } = opts;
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
    env
  );
}

describe("users route authorization (B1)", () => {
  it("rejects PUT from non-admin with 403", async () => {
    const res = await call("/api/user/1", {
      method: "PUT",
      token: userToken,
      body: { full_name: "x" },
    });
    expect(res.status).toBe(403);
  });

  it("rejects POST from non-admin with 403", async () => {
    const res = await call("/api/user", {
      method: "POST",
      token: userToken,
      body: { username: "a", password: "p", role_id: 1, branch_id: 1 },
    });
    expect(res.status).toBe(403);
  });

  it("rejects DELETE from non-admin with 403", async () => {
    const res = await call("/api/user/1", { method: "DELETE", token: userToken });
    expect(res.status).toBe(403);
  });

  it("keeps GET list open to any authenticated user", async () => {
    const res = await call("/api/user", { token: userToken });
    expect(res.status).toBe(200);
  });
});

describe("users route validation (B2)", () => {
  it("rejects POST missing required fields with 400", async () => {
    const res = await call("/api/user", {
      method: "POST",
      token: adminToken,
      body: { username: "a" },
    });
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.success).toBe(false);
    expect(json.message).toBeTruthy();
  });

  it("rejects POST with unknown extra keys (strict) with 400", async () => {
    const res = await call("/api/user", {
      method: "POST",
      token: adminToken,
      body: {
        username: "a",
        password: "p",
        role_id: 1,
        branch_id: 1,
        evil: 1,
      },
    });
    expect(res.status).toBe(400);
  });

  it("rejects invalid JSON body with 400", async () => {
    const res = await app.request(
      "/api/user",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" },
        body: "{not json",
      },
      makeEnv()
    );
    expect(res.status).toBe(400);
  });
});

describe("users route password disclosure (B3)", () => {
  it("GET by id does not return the password hash", async () => {
    const env = makeEnv({
      DB: mockD1([
        { id: 1, username: "a", password: "$2b$hash", email: "e@x.com" },
      ]),
    });
    const res = await call("/api/user/1", { token: adminToken, env });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(Array.isArray(json.data)).toBe(true);
    expect(json.data[0]).not.toHaveProperty("password");
    expect(json.data[0].username).toBe("a");
  });

  it("DELETE does not return the password hash", async () => {
    const env = makeEnv({
      DB: mockD1([
        { id: 2, username: "b", password: "$2b$hash", email: "b@x.com" },
      ]),
    });
    const res = await call("/api/user/2", {
      method: "DELETE",
      token: adminToken,
      env,
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(Array.isArray(json.data)).toBe(true);
    expect(json.data[0]).not.toHaveProperty("password");
    expect(json.data[0].username).toBe("b");
  });
});
