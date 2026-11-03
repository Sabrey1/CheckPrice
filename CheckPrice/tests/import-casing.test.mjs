import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const srcRoot = path.join(here, "..", "src");
const routerSrc = readFileSync(path.join(srcRoot, "routes", "router.js"), "utf8");

// Walks src/ segment-by-segment requiring byte-exact names, so a mismatch that
// Windows hides (case-insensitive FS) fails on case-sensitive CI.
function exactCaseExists(relFromSrc) {
  const segments = relFromSrc.split("/");
  let current = srcRoot;
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    let entries;
    try {
      entries = readdirSync(current);
    } catch {
      return false;
    }
    if (entries.includes(seg)) {
      current = path.join(current, seg);
      continue;
    }
    // Extensionless import (e.g. '@/composable/useAuth') — exact name + one ext.
    const isLast = i === segments.length - 1;
    const withExt =
      isLast &&
      entries.find((e) => e === `${seg}.js` || e === `${seg}.vue` || e === `${seg}.mjs`);
    if (withExt) {
      current = path.join(current, withExt);
      continue;
    }
    return false;
  }
  return true;
}

test("every @/ import in router.js resolves with exact casing (B7)", () => {
  const specs = [...routerSrc.matchAll(/from\s+['"]@\/([^'"]+)['"]/g)].map((m) => m[1]);
  assert.ok(specs.length > 0, "expected @/ imports in router.js");
  const mismatches = specs.filter((s) => !exactCaseExists(s));
  assert.deepEqual(
    mismatches,
    [],
    `case-mismatched import specifiers: ${mismatches.join(", ")}`
  );
});

// The working tree can look correct on Windows while the index still stores
// the old casing, so a Linux clone materialises the wrong filename and Vite
// fails to resolve the import. Pin the casing recorded in the git index.
test("git index tracks RoleList.vue and Userlist.vue with exact casing (B7)", (t) => {
  let gitRoot;
  try {
    gitRoot = execSync("git rev-parse --show-toplevel", {
      cwd: srcRoot,
      encoding: "utf8",
    }).trim();
  } catch {
    t.skip("not a git checkout");
    return;
  }
  const roleDir = path.relative(gitRoot, path.join(srcRoot, "Role")).replaceAll("\\", "/");
  const userDir = path.relative(gitRoot, path.join(srcRoot, "User")).replaceAll("\\", "/");
  const tracked = execSync(`git ls-files -- "${roleDir}" "${userDir}"`, {
    cwd: gitRoot,
    encoding: "utf8",
  })
    .split(/\r?\n/)
    .filter(Boolean);
  assert.ok(tracked.includes(`${roleDir}/RoleList.vue`), `index must track ${roleDir}/RoleList.vue; got ${tracked.join(", ")}`);
  assert.ok(tracked.includes(`${userDir}/Userlist.vue`), `index must track ${userDir}/Userlist.vue; got ${tracked.join(", ")}`);
  assert.ok(!tracked.includes(`${roleDir}/Rolelist.vue`), "index must not track the old Rolelist.vue casing");
  assert.ok(!tracked.includes(`${userDir}/UserList.vue`), "index must not track the old UserList.vue casing");
});
