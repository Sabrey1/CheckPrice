import type { Context } from "hono";
import type { ZodType } from "zod";

type Validated<T> = { ok: true; data: T } | { ok: false; response: Response };

// Reads the JSON body and validates it against a strict schema.
// Failure returns a 400 Response with the project's {success, message} shape.
export async function readValidatedBody<T>(
  c: Context,
  schema: ZodType<T>
): Promise<Validated<T>> {
  let raw: unknown;
  try {
    raw = await c.req.json();
  } catch {
    return {
      ok: false,
      response: c.json({ success: false, message: "Invalid JSON format" }, 400),
    };
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      response: c.json({ success: false, message: "Invalid input" }, 400),
    };
  }

  return { ok: true, data: parsed.data };
}
