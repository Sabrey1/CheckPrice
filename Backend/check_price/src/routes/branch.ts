import { Hono } from "hono";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDB } from "../config/db";
import { branchs } from "../db/schema/branch";
import { requireRole, type AppEnv } from "../middleware/auth";
import { readValidatedBody } from "../lib/validate";

export const Routerbranch = new Hono<AppEnv>();

// Strict schemas: unknown keys are rejected (mass assignment, B2).
export const createBranchSchema = z.strictObject({
  name: z.string().min(1).max(100),
  address: z.string().min(1).max(300),
  phone: z.string().min(1).max(30),
  status: z.string().min(1).max(50),
});

export const updateBranchSchema = z.strictObject({
  name: z.string().min(1).max(100).optional(),
  address: z.string().min(1).max(300).optional(),
  phone: z.string().min(1).max(30).optional(),
  status: z.string().min(1).max(50).optional(),
});

// GET ALL
Routerbranch.get("/", async (c) => {
  const db = getDB(c.env.DB);

  const data = await db.select().from(branchs).all();

  return c.json({
    success: true,
    data,
  });
});

// GET BY ID
Routerbranch.get("/:id", async (c) => {
  const db = getDB(c.env.DB);
  const id = c.req.param("id");

  const data = await db.select().from(branchs).where(eq(branchs.id, Number(id))).all();

  return c.json({
    success: true,
    data,
  });
});

// post
Routerbranch.post("/", requireRole("admin"), async (c) => {
  const db = getDB(c.env.DB);

  const body = await readValidatedBody(c, createBranchSchema);
  if (!body.ok) return body.response;

  const data = await db.insert(branchs).values(body.data).returning().all();

  return c.json({
    success: true,
    data,
  });
});

// put
Routerbranch.put("/:id", requireRole("admin"), async (c) => {
  const db = getDB(c.env.DB);
  const id = c.req.param("id");

  const body = await readValidatedBody(c, updateBranchSchema);
  if (!body.ok) return body.response;

  const data = await db
    .update(branchs)
    .set(body.data)
    .where(eq(branchs.id, Number(id)))
    .returning()
    .all();

  return c.json({
    success: true,
    data,
  });
});

//delete
Routerbranch.delete("/:id", requireRole("admin"), async (c) => {
  const db = getDB(c.env.DB);
  const id = c.req.param("id");

  const data = await db.delete(branchs).where(eq(branchs.id, Number(id))).returning().all();

  return c.json({
    success: true,
    data,
  });
});
