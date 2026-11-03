import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");

test("setUser stores role_name in userRole, not role_id (B9)", () => {
  const src = readFileSync(path.join(root, "src", "composable", "useAuth.js"), "utf8");
  assert.ok(
    /setItem\('userRole',\s*String\(user\.role_name/.test(src),
    "localStorage.userRole must be set from user.role_name"
  );
  assert.ok(
    /userRole\.value\s*=\s*String\(user\.role_name/.test(src),
    "userRole.value must be set from user.role_name"
  );
  assert.ok(
    !src.includes("String(user.role_id)"),
    "role_id must no longer be stored as the role"
  );
});

test("CategoryList reads branch_id from the stored user object (B9)", () => {
  const src = readFileSync(path.join(root, "src", "Category", "CategoryList.vue"), "utf8");
  assert.ok(
    !src.includes("localStorage.getItem('branch_id')"),
    "branch_id is never written to localStorage; must read it from the user object"
  );
  assert.ok(
    src.includes("JSON.parse(localStorage.getItem('user'))?.branch_id"),
    "expected branch_id fallback from the stored user"
  );
});
