import { test } from "node:test";
import assert from "node:assert/strict";

import { safeRedirectPath } from "./redirect";
import { loginSchema } from "./schemas";
import { hashPassword, verifyPassword } from "./password";

test("safeRedirectPath keeps same-site paths", () => {
  assert.equal(safeRedirectPath("/inventory?page=2"), "/inventory?page=2");
});

test("safeRedirectPath blocks open redirects", () => {
  for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example", "", null, "/login"]) {
    assert.equal(safeRedirectPath(bad), "/");
  }
});

test("loginSchema normalizes email and rejects bad input", () => {
  const ok = loginSchema.safeParse({ email: "  Admin@ERP.local ", password: "x" });
  assert.ok(ok.success);
  assert.equal(ok.data.email, "admin@erp.local");

  assert.equal(loginSchema.safeParse({ email: "not-an-email", password: "x" }).success, false);
  assert.equal(loginSchema.safeParse({ email: "a@b.co", password: "" }).success, false);
});

test("passwords are hashed, not stored as plain text", async () => {
  const hash = await hashPassword("s3cret-pass");
  assert.notEqual(hash, "s3cret-pass");
  assert.equal(await verifyPassword("s3cret-pass", hash), true);
  assert.equal(await verifyPassword("wrong", hash), false);
});
