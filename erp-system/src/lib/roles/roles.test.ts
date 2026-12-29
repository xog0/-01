/** Role rules (unit) and role changes on a real temporary database (integration). */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";

import { ALL_PERMISSIONS, PERMISSIONS } from "@/lib/auth/permissions";
import { createTestDb } from "@/lib/testing/test-db";
import { createRole, deleteRole, RoleError, updateRole } from "./mutations";
import { normalizePermissions } from "./rules";
import { createRoleSchema } from "./schemas";

test("normalize adds <module>.read, drops unknown keys and duplicates", () => {
  assert.deepEqual(normalizePermissions(["sales.create", "sales.create", "hack.everything"]), ["sales.read", "sales.create"]);
  assert.deepEqual(normalizePermissions(["reports.read"]), ["reports.read"]);
  assert.deepEqual(normalizePermissions([]), []);
});

test("role key must be a safe lowercase identifier", () => {
  const base = { label: "مشرف", permissions: [] };
  assert.ok(createRoleSchema.safeParse({ ...base, name: "Sales-Lead" }).success, "lowercased");
  for (const bad of ["1abc", "a", "has space", "عربي", "x".repeat(40)]) {
    assert.equal(createRoleSchema.safeParse({ ...base, name: bad }).success, false, bad);
  }
});

const { db, cleanup } = createTestDb();
before(async () => {
  for (const [key, description] of Object.entries(PERMISSIONS)) await db.permission.create({ data: { key, description } });
  const admin = await db.role.create({ data: { name: "admin", description: "مدير النظام" } });
  const perms = await db.permission.findMany();
  await db.rolePermission.createMany({ data: perms.map((p) => ({ roleId: admin.id, permissionId: p.id })) });
  await db.role.create({ data: { name: "sales", description: "مبيعات" } });
});
after(cleanup);

const keysOf = async (roleId: number) =>
  (await db.rolePermission.findMany({ where: { roleId }, include: { permission: true } })).map((rp) => rp.permission.key).sort();

test("create a role with permissions (read added automatically)", async () => {
  const role = await createRole(db, { name: "sales_lead", label: "مشرف مبيعات", permissions: ["sales.create", "sales.return"] });
  assert.deepEqual(await keysOf(role.id), ["sales.create", "sales.read", "sales.return"]);
});

test("duplicate key or label, or no permissions, is rejected", async () => {
  await assert.rejects(createRole(db, { name: "sales_lead", label: "آخر", permissions: ["sales.read"] }), RoleError);
  await assert.rejects(createRole(db, { name: "other", label: "مشرف مبيعات", permissions: ["sales.read"] }), RoleError);
  await assert.rejects(createRole(db, { name: "empty", label: "فارغ", permissions: [] }), RoleError);
});

test("update replaces the permission set", async () => {
  const role = await db.role.findUniqueOrThrow({ where: { name: "sales_lead" } });
  await updateRole(db, { id: role.id, label: "مشرف المبيعات", permissions: ["customers.manage"] });
  assert.deepEqual(await keysOf(role.id), ["customers.manage", "customers.read"]);
  assert.equal((await db.role.findUniqueOrThrow({ where: { id: role.id } })).description, "مشرف المبيعات");
});

test("the admin role is locked", async () => {
  const admin = await db.role.findUniqueOrThrow({ where: { name: "admin" } });
  await assert.rejects(updateRole(db, { id: admin.id, label: "x", permissions: ["sales.read"] }), RoleError);
  assert.equal((await keysOf(admin.id)).length, ALL_PERMISSIONS.length, "still has everything");
});

test("delete: built-in roles and roles in use are protected", async () => {
  const sales = await db.role.findUniqueOrThrow({ where: { name: "sales" } });
  await assert.rejects(deleteRole(db, sales.id), RoleError);

  const lead = await db.role.findUniqueOrThrow({ where: { name: "sales_lead" } });
  const user = await db.user.create({ data: { name: "س", email: "s@x.test", passwordHash: "x", roleId: lead.id } });
  await assert.rejects(deleteRole(db, lead.id), (e: unknown) => e instanceof RoleError && e.message.includes("1 مستخدم"));

  await db.user.update({ where: { id: user.id }, data: { roleId: null } });
  await deleteRole(db, lead.id);
  assert.equal(await db.role.findUnique({ where: { id: lead.id } }), null);
  assert.equal(await db.rolePermission.count({ where: { roleId: lead.id } }), 0, "its permissions are removed too");
});
