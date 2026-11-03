import { hashPassword } from "../lib/password";
import { requireRole, type AppEnv } from "../middleware/auth";
import { readValidatedBody } from "../lib/validate";

import { Hono } from "hono";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDB } from "../config/db";
import { users } from "../db/schema/users";

export const RouterUser = new Hono<AppEnv>();

// Strict schemas: unknown keys are rejected (mass assignment, B2).
export const createUserSchema = z.strictObject({
  username: z.string().min(1).max(100),
  password: z.string().min(1).max(100),
  role_id: z.number().int(),
  branch_id: z.number().int(),
  full_name: z.string().max(200).nullable().optional(),
  phone: z.string().max(200).nullable().optional(),
  email: z.string().max(200).nullable().optional(),
  active: z.string().max(50).nullable().optional(),
  created_at: z.number().optional(),
});

export const updateUserSchema = z.strictObject({
  password: z.string().min(1).max(100).optional(),
  role_id: z.number().int().optional(),
  branch_id: z.number().int().optional(),
  full_name: z.string().max(200).nullable().optional(),
  phone: z.string().max(200).nullable().optional(),
  email: z.string().max(200).nullable().optional(),
  active: z.string().max(50).nullable().optional(),
  created_at: z.number().optional(),
});

// GET ALL
RouterUser.get("/", async (c) => {
  const db = getDB(c.env.DB);

  const data = await db.select().from(users).all();

  const result = data.map(({ password, ...user }) => user);

  return c.json({
    success: true,
    data: result,
  });
});

// GET BY ID
RouterUser.get("/:id", async (c) => {
  const db = getDB(c.env.DB);
  const id = c.req.param("id");

  const data = await db.select().from(users).where(eq(users.id, Number(id))).all();

  const result = data.map(({ password, ...user }) => user);

  return c.json({
    success: true,
    data: result,
  });
});

// post
RouterUser.post("/", requireRole("admin"), async (c) => {
  const db = getDB(c.env.DB);

  const body = await readValidatedBody(c, createUserSchema);
  if (!body.ok) return body.response;

  const data = await db
    .insert(users)
    .values({ ...body.data, password: await hashPassword(body.data.password) })
    .returning()
    .all();

  return c.json({
    success: true,
    data: data.map(({ password, ...user }) => user),
  });
});

// put
RouterUser.put("/:id", requireRole("admin"), async (c) => {
  const db = getDB(c.env.DB);
  const id = c.req.param("id");

  const body = await readValidatedBody(c, updateUserSchema);
  if (!body.ok) return body.response;

  const fields = { ...body.data };
  if (fields.password) {
    fields.password = await hashPassword(fields.password);
  }

  const data = await db
    .update(users)
    .set(fields)
    .where(eq(users.id, Number(id)))
    .returning()
    .all();

  return c.json({
    success: true,
    data: data.map(({ password, ...user }) => user),
  });
});

//delete
RouterUser.delete("/:id", requireRole("admin"), async (c) => {
  const db = getDB(c.env.DB);
  const id = c.req.param("id");

  const data = await db.delete(users).where(eq(users.id, Number(id))).returning().all();

  return c.json({
    success: true,
    data: data.map(({ password, ...user }) => user),
  });
});
