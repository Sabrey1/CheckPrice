import { Hono } from "hono";
import { z } from "zod";
import { eq, isNull, or } from "drizzle-orm";
import { getDB } from "../config/db";
import { roles } from "../db/schema/role";
import { requireRole, type AppEnv } from "../middleware/auth";
import { readValidatedBody } from "../lib/validate";

export const RouterRole = new Hono<AppEnv>();

// Strict schemas: unknown keys are rejected (mass assignment, B2).
export const createRoleSchema = z.strictObject({
  name: z.string().min(1).max(100),
  branch_id: z.number().int().nullable().optional(),
});

export const updateRoleSchema = z.strictObject({
  name: z.string().min(1).max(100).optional(),
  branch_id: z.number().int().nullable().optional(),
});

// GET ALL
RouterRole.get("/", async (c) => {
  const db = getDB(c.env.DB);

  const branch = c.get("user").branch_id;
  const requestedBranch = c.req.query("branch_id");
  if (!Number.isSafeInteger(branch) || branch < 1 ||
      (requestedBranch !== undefined && requestedBranch !== String(branch))) {
    return c.json({ success: false, message: "Branch access denied" }, 403);
  }
  const data = await db.select().from(roles)
    .where(or(eq(roles.branch_id, branch), isNull(roles.branch_id))).all();

  return c.json({
    success: true,
    data,
  });
});

// GET BY ID
RouterRole.get("/:id", async (c) => {
  const db = getDB(c.env.DB);
  const id = c.req.param("id");

  const data = await db.select().from(roles).where(eq(roles.id, Number(id))).all();

  return c.json({
    success: true,
    data,
  });
});

// post
RouterRole.post("/", requireRole("admin"), async (c) => {
  const db = getDB(c.env.DB);

  const body = await readValidatedBody(c, createRoleSchema);
  if (!body.ok) return body.response;

  const data = await db.insert(roles).values(body.data).returning().all();

  return c.json({
    success: true,
    data,
  });
});

// put
RouterRole.put("/:id", requireRole("admin"), async (c) => {
  const db = getDB(c.env.DB);
  const id = c.req.param("id");

  const body = await readValidatedBody(c, updateRoleSchema);
  if (!body.ok) return body.response;

  const data = await db
    .update(roles)
    .set(body.data)
    .where(eq(roles.id, Number(id)))
    .returning()
    .all();

  return c.json({
    success: true,
    data,
  });
});

//delete
RouterRole.delete("/:id", requireRole("admin"), async (c) => {
  const db = getDB(c.env.DB);
  const id = c.req.param("id");

  const data = await db.delete(roles).where(eq(roles.id, Number(id))).returning().all();

  return c.json({
    success: true,
    data,
  });
});
