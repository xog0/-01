import { test } from "node:test";
import assert from "node:assert/strict";

import { ALL_PERMISSIONS, can, PERMISSIONS, ROLES } from "./permissions";

const userWith = (role: keyof typeof ROLES) => ({ permissions: ROLES[role].permissions });

test("admin can do everything", () => {
  for (const p of ALL_PERMISSIONS) assert.ok(can(userWith("admin"), p), p);
});

test("sales cannot see accounting screens or manage users", () => {
  const sales = userWith("sales");
  assert.ok(can(sales, "sales.create"));
  assert.equal(can(sales, "reports.read"), false);
  assert.equal(can(sales, "purchases.read"), false);
  assert.equal(can(sales, "users.read"), false);
});

test("storekeeper handles stock but cannot sell", () => {
  const keeper = userWith("storekeeper");
  assert.ok(can(keeper, "inventory.adjust"));
  assert.equal(can(keeper, "sales.create"), false);
});

test("accountant only reads", () => {
  const accountant = userWith("accountant");
  assert.ok(can(accountant, "reports.read"));
  for (const p of accountant.permissions) assert.match(p, /\.read$/);
});

test("no user or no permissions means no access", () => {
  assert.equal(can(null, "sales.read"), false);
  assert.equal(can({ permissions: [] }, "sales.read"), false);
});

test("every role permission exists in the catalog", () => {
  for (const role of Object.values(ROLES)) {
    for (const p of role.permissions) assert.ok(p in PERMISSIONS, p);
  }
});
