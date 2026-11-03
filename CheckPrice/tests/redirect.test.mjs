import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { resolveRedirect } from "../src/utils/redirect.js";

test("keeps same-site relative redirect targets", () => {
  assert.equal(resolveRedirect("/category"), "/category");
  assert.equal(resolveRedirect("/login?x=1"), "/login?x=1");
});

test("defaults to / for non-string targets", () => {
  assert.equal(resolveRedirect(undefined), "/");
  assert.equal(resolveRedirect(null), "/");
  assert.equal(resolveRedirect(42), "/");
  assert.equal(resolveRedirect({}), "/");
  assert.equal(resolveRedirect(""), "/");
});

test("blocks external and protocol-relative targets", () => {
  assert.equal(resolveRedirect("//evil.com"), "/");
  assert.equal(resolveRedirect("https://evil.com"), "/");
  assert.equal(resolveRedirect("http://evil.com"), "/");
  assert.equal(resolveRedirect("\\evil.com"), "/");
  assert.equal(resolveRedirect("/\\evil.com"), "/");
  assert.equal(resolveRedirect("javascript:alert(1)"), "/");
});

test("Login.vue uses resolveRedirect for post-login navigation (B6)", () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const src = readFileSync(path.join(here, "..", "src", "Auth", "Login.vue"), "utf8");
  assert.ok(
    src.includes("resolveRedirect("),
    "Login.vue must navigate via resolveRedirect(route.query.redirect)"
  );
});
