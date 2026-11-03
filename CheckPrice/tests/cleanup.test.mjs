import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const stripComments = (src) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "");

test("public/robots.txt exists (B11)", () => {
  assert.ok(
    existsSync(path.join(root, "public", "robots.txt")),
    "public/robots.txt must exist"
  );
});

test("no native alert() calls anywhere in src (B12)", () => {
  const files = walk(path.join(root, "src")).filter((f) => /\.(vue|js)$/.test(f));
  const offenders = [];
  for (const f of files) {
    const src = stripComments(readFileSync(f, "utf8"));
    if (/(?<![\w.$])alert\(/.test(src)) {
      offenders.push(path.relative(root, f).replaceAll("\\", "/"));
    }
  }
  assert.deepEqual(offenders, [], `alert() still present in: ${offenders.join(", ")}`);
});

test("no console.log debug statements in the cleaned files (B12)", () => {
  const files = [
    "src/composable/useCategory.js",
    "src/composable/useProduct.js",
    "src/Layouts/sidebar.vue",
    "src/Product/ProductList.vue",
    "src/Category/CategoryList.vue",
  ];
  const offenders = files.filter((rel) => {
    const src = stripComments(readFileSync(path.join(root, rel), "utf8"));
    return src.includes("console.log(");
  });
  assert.deepEqual(offenders, [], `console.log still present in: ${offenders.join(", ")}`);
});
