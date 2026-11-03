import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");

const read = (rel) => readFileSync(path.join(root, rel), "utf8");

const pages = [
  ["src/User/Userlist.vue", "deleteUser"],
  ["src/Role/RoleList.vue", "deleteRole"],
  ["src/Branch/BranchList.vue", "deleteBranch"],
];

for (const [rel, deleteFn] of pages) {
  test(`${rel} defines its handlers, gating and RoleView import (B8)`, () => {
    const src = read(rel);
    assert.match(src, /userRole\s*=\s*ref\(/, "must define userRole ref");
    assert.match(
      src,
      /(?:function\s+checkLoginAndEdit|const\s+checkLoginAndEdit\s*=)/,
      "must define checkLoginAndEdit"
    );
    assert.match(
      src,
      /(?:function\s+checkLoginAndDelete|const\s+checkLoginAndDelete\s*=)/,
      "must define checkLoginAndDelete"
    );
    assert.ok(src.includes("import RoleView from"), "must import RoleView");
    assert.ok(src.includes(`${deleteFn}(`), `must call composable ${deleteFn}`);
  });
}

test("RoleView.vue exists and excludes the password field (B8)", () => {
  const rel = "src/Role/RoleView.vue";
  assert.ok(existsSync(path.join(root, rel)), `${rel} must exist`);
  const src = read(rel);
  assert.ok(
    src.includes("key !== 'password'"),
    "RoleView must filter the password field out of the shown values"
  );
});

test("composables export delete functions (B8)", () => {
  assert.ok(read("src/composable/useUser.js").includes("deleteUser"));
  assert.ok(read("src/composable/useRole.js").includes("deleteRole"));
  assert.ok(read("src/composable/useBranch.js").includes("deleteBranch"));
});

test("RoleList does not attach a ref as a resize listener", () => {
  const src = read("src/Role/RoleList.vue");
  assert.ok(
    !src.includes("addEventListener('resize', isMobile)"),
    "addEventListener needs a function, not the isMobile ref"
  );
});

test("RoleList and BranchList define their loading ref", () => {
  for (const rel of ["src/Role/RoleList.vue", "src/Branch/BranchList.vue"]) {
    const src = read(rel);
    assert.match(src, /loading\s*=\s*ref\(/, `${rel} must define loading`);
  }
});

const updatePages = [
  ["src/User/Userlist.vue", "updateUser"],
  ["src/Role/RoleList.vue", "updateRole"],
  ["src/Branch/BranchList.vue", "updateBranch"],
];

for (const [rel, updateFn] of updatePages) {
  test(`${rel} has a wired inline edit dialog (B8 edit)`, () => {
    const src = read(rel);
    assert.match(src, /editing\s*=\s*ref\(/, "must define editing ref");
    assert.ok(src.includes("<Dialog"), "must render an inline edit Dialog");
    assert.ok(
      src.includes(`${updateFn}(`),
      `must call composable ${updateFn} on save`
    );
    assert.ok(
      (src.match(/v-model/g) ?? []).length >= 2,
      "dialog visibility and fields must be v-model bound"
    );
  });
}

test("composables export update functions (B8 edit)", () => {
  assert.ok(read("src/composable/useUser.js").includes("updateUser"));
  assert.ok(read("src/composable/useRole.js").includes("updateRole"));
  assert.ok(read("src/composable/useBranch.js").includes("updateBranch"));
});

// PrimeVue's ToastService/ConfirmationService only render if the <Toast /> and
// <ConfirmDialog /> components are mounted per page — they are not global.
const feedbackPages = [
  "src/User/Userlist.vue",
  "src/Role/RoleList.vue",
  "src/Branch/BranchList.vue",
  "src/Product/ProductList.vue",
];

for (const rel of feedbackPages) {
  test(`${rel} mounts Toast and imports it (B12 feedback visible)`, () => {
    const src = read(rel);
    assert.ok(src.includes("<Toast"), "must render <Toast />");
    assert.match(
      src,
      /import\s+Toast\s+from\s+['"]primevue\/toast['"]/,
      "must import Toast from primevue/toast"
    );
  });
}

for (const rel of ["src/User/Userlist.vue", "src/Role/RoleList.vue", "src/Branch/BranchList.vue"]) {
  test(`${rel} mounts ConfirmDialog and imports it (B8 delete works)`, () => {
    const src = read(rel);
    assert.ok(src.includes("<ConfirmDialog"), "must render <ConfirmDialog />");
    assert.match(
      src,
      /import\s+ConfirmDialog\s+from\s+['"]primevue\/confirmdialog['"]/,
      "must import ConfirmDialog from primevue/confirmdialog"
    );
  });
}

test("CategoryList imports the Toast it renders", () => {
  const src = read("src/Category/CategoryList.vue");
  assert.ok(src.includes("<Toast"), "must render <Toast />");
  assert.match(
    src,
    /import\s+Toast\s+from\s+['"]primevue\/toast['"]/,
    "rendering <Toast /> without importing it renders nothing"
  );
});

test("CategoryList tolerates a null description in the edit form (B?)", () => {
  const src = read("src/Category/CategoryList.vue");
  assert.ok(
    src.includes("description.value = category.description ?? ''"),
    "openEdit must normalise null description to ''"
  );
  assert.ok(
    /description:\s*\(description\.value \?\? ''\)\.trim\(\)/.test(src),
    "saveCategory must not call trim() on a null description"
  );
});

test("CategoryList mobile import menu is gated reactively and errors are caught", () => {
  const src = read("src/Category/CategoryList.vue");
  assert.ok(
    src.includes("disabled: userRole.value !== 'admin'"),
    "menu item must compare the ref value and disable non-admins"
  );
  const start = src.indexOf("const handleImport");
  assert.ok(start !== -1, "must define handleImport");
  const body = src.slice(start, src.indexOf("\nconst ", start + 1));
  assert.ok(body.includes("try"), "handleImport must wrap the request in try");
  assert.ok(body.includes("catch"), "handleImport must catch failures");
  assert.ok(body.includes("toast.add"), "handleImport must surface failures as a toast");
});
