import { and, desc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { getDB } from "../config/db";
import { productCosts } from "../db/schema/product_cost";
import { readValidatedBody } from "../lib/validate";
import { requireRole, type AppEnv } from "../middleware/auth";

export const productCostRoutes = new Hono<AppEnv>();
const fields = z.strictObject({
  product_name: z.string().trim().min(1).max(200),
  cost: z.union([z.string().trim().min(1), z.number().nonnegative().max(Number.MAX_SAFE_INTEGER).transform(String)]),
});
const importRow = fields.extend({ creation: z.iso.datetime({ offset: true }).optional() });

productCostRoutes.use("*", async (c, next) => {
  const branch = c.get("user").branch_id;
  if (!Number.isSafeInteger(branch) || branch < 1)
    return c.json({ success: false, message: "Branch required" }, 403);
  await next();
});

function inBranch(id: string, branch: number) {
  return and(eq(productCosts.id, Number(id)), eq(productCosts.branch_id, branch));
}

productCostRoutes.get("/", async c => {
  const requestedBranch = c.req.query("branch_id");
  if (requestedBranch !== undefined && requestedBranch !== String(c.get("user").branch_id))
    return c.json({ success: false, message: "Branch access denied" }, 403);
  const data = await getDB(c.env.DB).select().from(productCosts)
    .where(eq(productCosts.branch_id, c.get("user").branch_id)).orderBy(desc(productCosts.id));
  return c.json({ success: true, data });
});

productCostRoutes.post("/", requireRole("admin"), async c => {
  const body = await readValidatedBody(c, fields);
  if (!body.ok) return body.response;
  const data = await getDB(c.env.DB).insert(productCosts).values({
    ...body.data, branch_id: c.get("user").branch_id, creation: new Date().toISOString(),
  }).returning();
  return c.json({ success: true, data }, 201);
});

productCostRoutes.post("/import", requireRole("admin"), async c => {
  const body = await readValidatedBody(c, z.array(importRow).min(1).max(5000));
  if (!body.ok) return body.response;
  // A single statement commits the whole file together and uses only three bindings.
  await c.env.DB.prepare(`
    INSERT INTO product_costs (branch_id, product_name, cost, creation)
    SELECT ?, value ->> '$.product_name', value ->> '$.cost', COALESCE(value ->> '$.creation', ?)
    FROM json_each(?)
  `).bind(c.get("user").branch_id, new Date().toISOString(), JSON.stringify(body.data)).run();
  return c.json({ success: true, count: body.data.length }, 201);
});

productCostRoutes.put("/:id", requireRole("admin"), async c => {
  const body = await readValidatedBody(c, fields);
  if (!body.ok) return body.response;
  const data = await getDB(c.env.DB).update(productCosts).set(body.data)
    .where(inBranch(c.req.param("id"), c.get("user").branch_id)).returning();
  if (!data.length) return c.json({ success: false, message: "Product cost not found" }, 404);
  return c.json({ success: true, data });
});

productCostRoutes.delete("/:id", requireRole("admin"), async c => {
  const data = await getDB(c.env.DB).delete(productCosts)
    .where(inBranch(c.req.param("id"), c.get("user").branch_id)).returning();
  if (!data.length) return c.json({ success: false, message: "Product cost not found" }, 404);
  return c.json({ success: true });
});
