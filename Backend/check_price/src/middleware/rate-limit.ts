import type { Context, MiddlewareHandler } from "hono";
import type { AppEnv } from "./auth";

const WINDOW_SECONDS = 60;
const MAX_VIOLATIONS = 5; // Permanent ban after 5 violations
const VIOLATION_EXPIRY_DAYS = 7; // Reset count after 7 days of good behavior

// Login limiting is KV-based (see RATE_LIMITER_TROUBLESHOOTING.md): the
// Cloudflare `ratelimits` binding did not enforce in production, so counting
// lives in the working IP_BAN_LIST namespace instead.
const LOGIN_WINDOW_SECONDS = 60;
const LOGIN_MAX_ATTEMPTS = 5;

type LoginWindowEntry = {
  count: number;
  resetAt: number;
  penalized: boolean;
};

function clientIp(c: Context<AppEnv>) {
  return (
    c.req.header("cf-connecting-ip") ??
    c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

function rateLimited(c: Context<AppEnv>, message: string) {
  c.header("Retry-After", String(WINDOW_SECONDS));
  return c.json({ success: false, message }, 429);
}

async function checkPermanentBan(c: Context<AppEnv>, ip: string): Promise<boolean> {
  const banList = c.env.IP_BAN_LIST;
  if (!banList) {
    console.warn("IP_BAN_LIST binding is missing - permanent bans disabled");
    return false;
  }

  const banRecord = await banList.get(`ban:${ip}`);
  if (banRecord) {
    const data = JSON.parse(banRecord);
    return data.permanent === true;
  }
  return false;
}

async function trackViolation(c: Context<AppEnv>, ip: string) {
  const banList = c.env.IP_BAN_LIST;
  if (!banList) {
    return;
  }

  const key = `violations:${ip}`;
  const existing = await banList.get(key);

  let violations = 1;
  if (existing) {
    const data = JSON.parse(existing);
    violations = data.count + 1;
  }

  // Permanent ban after MAX_VIOLATIONS
  if (violations >= MAX_VIOLATIONS) {
    await banList.put(
      `ban:${ip}`,
      JSON.stringify({
        permanent: true,
        violations: violations,
        banned_at: new Date().toISOString(),
        reason: "Exceeded maximum rate-limit violations"
      })
    );
    console.log(`PERMANENT BAN: IP ${ip} banned after ${violations} violations`);
  } else {
    // Track violation count (expires after 7 days)
    const expirySeconds = VIOLATION_EXPIRY_DAYS * 24 * 60 * 60;
    await banList.put(
      key,
      JSON.stringify({ count: violations, last: new Date().toISOString() }),
      { expirationTtl: expirySeconds }
    );
    console.log(`VIOLATION: IP ${ip} - ${violations}/${MAX_VIOLATIONS}`);
  }
}

export const loginRateLimiter: MiddlewareHandler<AppEnv> = async (c, next) => {
  const ip = clientIp(c);

  // Check permanent ban first
  const isPermanentlyBanned = await checkPermanentBan(c, ip);
  if (isPermanentlyBanned) {
    return c.json(
      {
        success: false,
        message: "Your IP address has been permanently banned due to repeated violations. Contact support if you believe this is an error."
      },
      403
    );
  }

  const banList = c.env.IP_BAN_LIST;

  // Fail closed: don't silently disable login protection if the binding is missing.
  if (!banList) {
    console.error("IP_BAN_LIST binding is missing");
    return c.json({ success: false, message: "Internal server error" }, 500);
  }

  // Read the username for the per-account limit. Hono caches the body, so the
  // login route can call c.req.json() again safely.
  let username = "";
  try {
    const body = await c.req.json();
    if (typeof body?.username === "string") {
      username = body.username.trim().toLowerCase();
    }
  } catch {
    // Invalid JSON: the route will reject it. The IP limit still applies.
  }

  const keys = [`rl:ip:${ip}`];
  if (username) {
    keys.push(`rl:user:${username}`);
  }

  const now = Date.now();
  const ttl = LOGIN_WINDOW_SECONDS * 2;

  for (const key of keys) {
    const raw = await banList.get(key);

    let entry: LoginWindowEntry | null = null;
    if (raw) {
      try {
        entry = JSON.parse(raw);
      } catch {
        entry = null;
      }
    }

    // New window: first attempt, or the previous window has expired.
    if (!entry || now >= entry.resetAt) {
      const fresh: LoginWindowEntry = {
        count: 1,
        resetAt: now + LOGIN_WINDOW_SECONDS * 1000,
        penalized: false,
      };
      await banList.put(key, JSON.stringify(fresh), { expirationTtl: ttl });
      continue;
    }

    // Window still open.
    if (entry.count >= LOGIN_MAX_ATTEMPTS) {
      if (!entry.penalized) {
        // One violation per window (matches test_permanent_ban.sh cadence).
        entry.penalized = true;
        await banList.put(key, JSON.stringify(entry), { expirationTtl: ttl });
        await trackViolation(c, ip);
      }
      return rateLimited(c, "Too many login attempts. Please try again later.");
    }

    entry.count += 1;
    await banList.put(key, JSON.stringify(entry), { expirationTtl: ttl });
  }

  await next();
};

export const apiIpRateLimiter: MiddlewareHandler<AppEnv> = async (c, next) => {
  const ip = clientIp(c);

  if (await checkPermanentBan(c, ip)) {
    return c.json({ success: false, message: "IP blocked" }, 403);
  }

  const limiter = c.env.API_RATE_LIMIT;

  if (!limiter) {
    console.error("API_RATE_LIMIT binding is missing");
    return c.json({ success: false, message: "Internal server error" }, 500);
  }

  const result = await limiter.limit({ key: `api:ip:${ip}` });
  if (!result.success) {
    await trackViolation(c, ip);
    return c.json({ success: false, message: "IP blocked" }, 403);
  }

  await next();
};

export const apiRateLimiter: MiddlewareHandler<AppEnv> = async (c, next) => {
  const userLimiter = c.env.API_RATE_LIMIT;
  const roleLimiter = c.env.API_ROLE_RATE_LIMIT;
  const branchLimiter = c.env.API_BRANCH_RATE_LIMIT;

  // Fail closed: don't silently disable API protection if a binding is missing.
  if (!userLimiter || !roleLimiter || !branchLimiter) {
    console.error("API rate limit binding is missing");
    return c.json({ success: false, message: "Internal server error" }, 500);
  }

  // Auth runs before this middleware, so we can limit per user, role, and branch.
  const user = c.get("user");
  const checks: Promise<RateLimitOutcome>[] = [];

  if (user?.sub) {
    checks.push(userLimiter.limit({ key: `api:user:${user.sub}` }));
  }
  if (user?.role_id != null) {
    checks.push(roleLimiter.limit({ key: `api:role:${user.role_id}` }));
  }
  if (user?.branch_id != null) {
    checks.push(branchLimiter.limit({ key: `api:branch:${user.branch_id}` }));
  }

  // Should not happen after authMiddleware, but keep a safe fallback.
  if (checks.length === 0) {
    checks.push(userLimiter.limit({ key: `api:ip:${clientIp(c)}` }));
  }

  const results = await Promise.all(checks);

  if (results.some((result) => !result.success)) {
    await trackViolation(c, clientIp(c));
    return c.json({ success: false, message: "IP blocked" }, 403);
  }

  await next();
};
