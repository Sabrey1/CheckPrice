import { and, eq } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { getDB } from "../config/db";
import { customers } from "../db/schema/customer";
import { readValidatedBody } from "../lib/validate";
import { requireRole, type AppEnv } from "../middleware/auth";

export const customerRoutes = new Hono<AppEnv>();
const createCustomer = z.strictObject({
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().min(1).max(30),
  description: z.string().max(2000).optional(),
});
const updateCustomer = createCustomer.partial().refine(body => Object.keys(body).length > 0);

customerRoutes.use("*", async (c, next) => {
  const branchId = c.get("user").branch_id;
  const requestedBranch = c.req.query("branch_id");
  if (!Number.isSafeInteger(branchId) || branchId <= 0 ||
      (requestedBranch !== undefined && requestedBranch !== String(branchId))) {
    return c.json({ success: false, message: "Branch access denied" }, 403);
  }
  await next();
});

function customerInBranch(id: string, branchId: number) {
  return and(eq(customers.id, Number(id)), eq(customers.branch_id, branchId));
}

customerRoutes.use("/:id", async (c, next) => {
  const id = c.req.param("id");
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) {
    return c.json({ success: false, message: "Invalid customer ID" }, 400);
  }
  await next();
});

customerRoutes.get("/", async (c) => {
  const data = await getDB(c.env.DB).select().from(customers)
    .where(eq(customers.branch_id, c.get("user").branch_id)).all();
  return c.json({ success: true, data });
});

customerRoutes.get("/:id", async (c) => {
  const data = await getDB(c.env.DB).select().from(customers)
    .where(customerInBranch(c.req.param("id"), c.get("user").branch_id)).all();
  if (!data.length) return c.json({ success: false, message: "Customer not found" }, 404);
  return c.json({ success: true, data });
});

customerRoutes.post("/", requireRole("admin"), async (c) => {
  const body = await readValidatedBody(c, createCustomer);
  if (!body.ok) return body.response;
  const data = await getDB(c.env.DB).insert(customers).values({ ...body.data, branch_id: c.get("user").branch_id }).returning().all();
  return c.json({ success: true, data }, 201);
});

customerRoutes.put("/:id", requireRole("admin"), async (c) => {
  const body = await readValidatedBody(c, updateCustomer);
  if (!body.ok) return body.response;
  const data = await getDB(c.env.DB).update(customers).set(body.data)
    .where(customerInBranch(c.req.param("id"), c.get("user").branch_id)).returning().all();
  if (!data.length) return c.json({ success: false, message: "Customer not found" }, 404);
  return c.json({ success: true, data });
});

customerRoutes.delete("/:id", requireRole("admin"), async (c) => {
  const data = await getDB(c.env.DB).delete(customers)
    .where(customerInBranch(c.req.param("id"), c.get("user").branch_id)).returning().all();
  if (!data.length) return c.json({ success: false, message: "Customer not found" }, 404);
  return c.json({ success: true, data });
});
