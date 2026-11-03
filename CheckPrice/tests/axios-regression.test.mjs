import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const src = readFileSync(path.join(here, "..", "services", "axios.js"), "utf8");

test("axios interceptor checks window.location.pathname (B5)", () => {
  assert.ok(
    src.includes("window.location.pathname"),
    "expected window.location.pathname in services/axios.js"
  );
});

test("axios interceptor no longer contains the patname typo", () => {
  assert.ok(!src.includes("patname"), "patname typo must be gone");
});
