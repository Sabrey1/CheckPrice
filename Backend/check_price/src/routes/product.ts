import { Hono } from "hono";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDB } from "../config/db";
import { products } from "../db/schema/product";
import { requireRole, type AppEnv } from "../middleware/auth";
import { readValidatedBody } from "../lib/validate";

export const Routerproduct = new Hono<AppEnv>();

// Strict schemas: unknown keys are rejected (mass assignment, B2).
// Payloads pinned from ProductList.vue/useProduct.js: create sends
// {name, sale_price, cost_price, description, category_id, created_at,
//  branch_id}; update reuses the same payload minus branch_id.
export const createProductSchema = z.strictObject({
  name: z.string().min(1).max(200),
  sale_price: z.string().max(50).nullable().optional(),
  cost_price: z.string().max(50).nullable().optional(),
  description: z.string().max(1000).nullable().optional(),
  category_id: z.number().int(),
  branch_id: z.number().int(),
  created_at: z.number().optional(),
});

export const updateProductSchema = z.strictObject({
  name: z.string().min(1).max(200).optional(),
  sale_price: z.string().max(50).nullable().optional(),
  cost_price: z.string().max(50).nullable().optional(),
  description: z.string().max(1000).nullable().optional(),
  category_id: z.number().int().optional(),
  created_at: z.number().optional(),
});

// GET ALL
Routerproduct.get("/", async (c) => {
  const db = getDB(c.env.DB);

  const branchId = c.req.query("branch_id");

  const data = await db
    .select()
    .from(products)
    .where(
      branchId
        ? eq(products.branch_id, Number(branchId))
        : undefined
    )
    .all();
  return c.json({
    success: true,
    data,
  });
});

Routerproduct.get("/export", async (c) => {
  const db = getDB(c.env.DB);

  const branchId = c.req.query("branch_id");

  if (!branchId) {
    return c.json(
      {
        message: "branch_id is required",
      },
      400
    );
  }

  const data = await db
    .select({
      id: products.id,
      name: products.name,
      branch_id: products.branch_id,
      category_id: products.category_id,
      cost_price: products.cost_price,
      sale_price: products.sale_price,
      description: products.description,
      created_at: products.created_at,
    })
    .from(products)
    .where(eq(products.branch_id, Number(branchId)))
    .all();

  const header =
    "id,name,branch_id,category_id, cost_price, sale_price,description,created_at";

  const rows = data.map((item) => {
    return [
      item.id,
      csvEscape(item.name),
      csvEscape(item.branch_id), 
      csvEscape(item.category_id),
      csvEscape(item.cost_price),
      csvEscape(item.sale_price),
      csvEscape(item.description),
      item.created_at ?? "",
    ].join(",");
  });

  // UTF-8 BOM
  const csv =
    "\uFEFF" +
    [header, ...rows].join("\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",

      "Content-Disposition":
        `attachment; filename="product_branch_${branchId}.csv"`,
    },
  });
});
 
Routerproduct.get("/template", (c) => {
  const csv =
    "\uFEFF" +
    "name,category_id,branch_id,cost_price,sale_price,description\n";

  return new Response(csv, {
    headers: {
      "Content-Type":
        "text/csv; charset=utf-8",

      "Content-Disposition":
        'attachment; filename="product_template.csv"',
    },
  });
});

Routerproduct.post("/import", requireRole("admin"), async (c) => {
  try {
    const body = await c.req.parseBody();

    const file = body.file;
 
    if (!(file instanceof File)) {
      return c.json(
        {
          success: false,
          message: "CSV file is required",
        },
        400
      );
    }

    if (!file.name.toLowerCase().endsWith(".csv")) {
      return c.json(
        {
          success: false,
          message: "Only CSV files are allowed",
        },
        400
      );
    }

    const buffer = await file.arrayBuffer();

    const decoder = new TextDecoder("utf-8");

    let text = decoder.decode(buffer);

    // Remove UTF-8 BOM
    text = text.replace(/^\uFEFF/, "");
 
 
    const rows = parseCSV(text);

    if (rows.length === 0) {
      return c.json(
        {
          success: false,
          message: "CSV has no data rows",
        },
        400
      );
    }

    const db = getDB(c.env.DB);

    let inserted = 0;
    let skipped = 0;
 

    for (const row of rows) {
        const name = row.name?.trim();

        if (!name) {
          skipped++;
          continue;
        }

        // branch_id is required
        const branchId = Number(row.branch_id?.trim());

        if (!row.branch_id?.trim() || Number.isNaN(branchId)) {
          skipped++;
          continue;
        }

        // category_id is required
        const categoryId = Number(row.category_id?.trim());

        if (!row.category_id?.trim() || Number.isNaN(categoryId)) {
          skipped++;
          continue;
        }

        const costPrice = row.cost_price?.trim();
        const salePrice = row.sale_price?.trim();

        if (!costPrice || !salePrice) {
          skipped++;
          continue;
        }

        const description = row.description?.trim() || null;

        await db.insert(products).values({
          name,
          branch_id: branchId,
          category_id: categoryId,
          cost_price: costPrice,
          sale_price: salePrice,
          description,
          created_at: Date.now(),
        });

        inserted++;
      }

    return c.json({
      success: true,
      message: "Import completed successfully",
      total: rows.length,
      inserted,
      skipped,
    });
  } catch (error) {
  
    return c.json(
      {
        success: false,
        message: "Import failed",
        error:
          error instanceof Error
            ? error.message
            : String(error),
      },
      500
    );
  }
});

// GET BY ID
Routerproduct.get("/:id", async (c) => {
  const db = getDB(c.env.DB);
  const id = c.req.param("id");

  const data = await db.select().from(products).where(eq(products.id, Number(id))).all();

  return c.json({
    success: true,
    data,
  });
});

// post 
Routerproduct.post("/", requireRole("admin"), async (c) => {
  const db = getDB(c.env.DB);

  const body = await readValidatedBody(c, createProductSchema);
  if (!body.ok) return body.response;

  const data = await db.insert(products).values(body.data).returning().all();

  return c.json({
    success: true,
    data,
  });
});

// put
Routerproduct.put("/:id", requireRole("admin"), async (c) => {
  const db = getDB(c.env.DB);
  const id = c.req.param("id");

  const body = await readValidatedBody(c, updateProductSchema);
  if (!body.ok) return body.response;

  const data = await db
    .update(products)
    .set(body.data)
    .where(eq(products.id, Number(id)))
    .returning()
    .all();

  return c.json({
    success: true,
    data,
  });
});

//delete
Routerproduct.delete("/:id", requireRole("admin"), async (c) => {
  const db = getDB(c.env.DB);
  const id = c.req.param("id");

  const data = await db.delete(products).where(eq(products.id, Number(id))).returning().all();

  return c.json({
    success: true,
    data,
  });
});

function csvEscape(
  value: string | number | null | undefined
): string {
  if (value === null || value === undefined) {
    return "";
  }

  const stringValue = String(value);

  if (
    stringValue.includes(",") ||
    stringValue.includes('"') ||
    stringValue.includes("\n")
  ) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }

  return stringValue;
}

function parseCSV(
  text: string
): Record<string, string>[] {
  const lines = text
    .replace(/\r/g, "")
    .split("\n")
    .filter((line) => line.trim() !== "");

  if (lines.length < 2) {
    return [];
  }

  const headers = parseCSVLine(lines[0]).map(
    (header) =>
      header
        .replace(/^\uFEFF/, "")
        .trim()
        .toLowerCase()
  );

  console.log("CSV HEADERS:", headers);

  return lines.slice(1).map((line) => {
    const values = parseCSVLine(line);

    const row: Record<string, string> = {};

    headers.forEach((header, index) => {
      row[header] =
        values[index]?.trim() ?? "";
    });

    return row;
  });
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];

  let current = "";
  let insideQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      if (
        insideQuotes &&
        line[i + 1] === '"'
      ) {
        current += '"';
        i++;
      } else {
        insideQuotes = !insideQuotes;
      }
    } else if (
      char === "," &&
      !insideQuotes
    ) {
      result.push(current);
      current = "";
    } else {
      current += char;
    }
  }

  result.push(current);

  return result;
}