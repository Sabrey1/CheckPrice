import { afterEach, describe, expect, it, vi } from "vitest";
import { Hono } from "hono";
import { loginRateLimiter } from "../src/middleware/rate-limit";
import { type AppEnv } from "../src/middleware/auth";
import { makeEnv, memoryKV } from "./helpers";

function makeLimiterApp() {
  return new Hono<AppEnv>()
    .use("*", loginRateLimiter)
    .post("/login", (c) => c.json({ success: true, data: "ok" }));
}

function post(
  app: Hono<AppEnv>,
  env: ReturnType<typeof makeEnv>,
  opts: { ip?: string; username?: string } = {}
) {
  const { ip = "1.2.3.4", username = "victim" } = opts;
  return app.request(
    "/login",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "cf-connecting-ip": ip,
      },
      body: JSON.stringify({ username, password: "x" }),
    },
    env
  );
}

afterEach(() => {
  vi.useRealTimers();
});

describe("login rate limiter (B4) — KV based", () => {
  it("allows the first 5 attempts in a window", async () => {
    const env = makeEnv({ IP_BAN_LIST: memoryKV() });
    const app = makeLimiterApp();
    for (let i = 0; i < 5; i++) {
      const res = await post(app, env);
      expect(res.status).toBe(200);
    }
  });

  it("blocks the 6th attempt with 429 and Retry-After", async () => {
    const env = makeEnv({ IP_BAN_LIST: memoryKV() });
    const app = makeLimiterApp();
    for (let i = 0; i < 5; i++) {
      await post(app, env);
    }
    const res = await post(app, env);
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("60");
    const json = await res.json();
    expect(json.success).toBe(false);
    expect(json.message).toBe("Too many login attempts. Please try again later.");
  });

  it("tracks exactly one violation per window no matter how many retries", async () => {
    const kv = memoryKV();
    const env = makeEnv({ IP_BAN_LIST: kv });
    const app = makeLimiterApp();
    for (let i = 0; i < 6; i++) {
      await post(app, env);
    }
    for (let i = 0; i < 9; i++) {
      const res = await post(app, env);
      expect(res.status).toBe(429);
    }
    const violationKeys = [...kv.store.keys()].filter((k) => k.startsWith("violations:"));
    expect(violationKeys).toEqual(["violations:1.2.3.4"]);
    const record = JSON.parse(kv.store.get("violations:1.2.3.4") as string);
    expect(record.count).toBe(1);
  });

  it("counts attempts per username across different IPs", async () => {
    const env = makeEnv({ IP_BAN_LIST: memoryKV() });
    const app = makeLimiterApp();
    // 5 attempts from IP1 for alice — all pass
    for (let i = 0; i < 5; i++) {
      const res = await post(app, env, { ip: "1.2.3.4", username: "alice" });
      expect(res.status).toBe(200);
    }
    // First attempt from a fresh IP but same username must be blocked by the user key
    const res = await post(app, env, { ip: "5.6.7.8", username: "alice" });
    expect(res.status).toBe(429);
  });

  it("resets the counter after the window expires", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-02T00:00:00Z"));
    const env = makeEnv({ IP_BAN_LIST: memoryKV() });
    const app = makeLimiterApp();
    for (let i = 0; i < 5; i++) {
      await post(app, env);
    }
    expect((await post(app, env)).status).toBe(429);
    vi.setSystemTime(new Date("2026-11-02T00:01:01Z"));
    const res = await post(app, env);
    expect(res.status).toBe(200);
  });

  it("returns 403 for a permanently banned IP before counting", async () => {
    const kv = memoryKV();
    await kv.put("ban:9.9.9.9", JSON.stringify({ permanent: true }));
    const env = makeEnv({ IP_BAN_LIST: kv });
    const app = makeLimiterApp();
    const res = await post(app, env, { ip: "9.9.9.9" });
    expect(res.status).toBe(403);
    const json = await res.json();
    expect(json.message).toContain("permanently banned");
    // no counting happened for this IP
    expect([...kv.store.keys()].some((k) => k.startsWith("rl:ip:9.9.9.9"))).toBe(false);
  });

  it("fails closed with 500 when IP_BAN_LIST is missing", async () => {
    const env = makeEnv({ IP_BAN_LIST: undefined });
    const app = makeLimiterApp();
    const res = await post(app, env);
    expect(res.status).toBe(500);
  });
});
