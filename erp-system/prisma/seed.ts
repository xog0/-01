import "dotenv/config";
import { randomBytes } from "node:crypto";

import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/auth/password";
import { PERMISSIONS, ROLES, type RoleName } from "../src/lib/auth/permissions";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.");

const db = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url }) });

/** An empty or missing value counts as "not set". */
function envPassword(name: string) {
  const value = process.env[name]?.trim() || undefined;
  if (value && value.length < 8) throw new Error(`${name} must be at least 8 characters.`);
  return value;
}

/** Make the permissions and roles tables match src/lib/auth/permissions.ts. */
async function syncRolesAndPermissions() {
  for (const [key, description] of Object.entries(PERMISSIONS)) {
    await db.permission.upsert({ where: { key }, update: { description }, create: { key, description } });
  }

  for (const [name, role] of Object.entries(ROLES)) {
    const { id: roleId } = await db.role.upsert({
      where: { name },
      update: { description: role.label },
      create: { name, description: role.label },
    });
    const permissions = await db.permission.findMany({
      where: { key: { in: [...role.permissions] } },
      select: { id: true },
    });
    await db.$transaction([
      db.rolePermission.deleteMany({ where: { roleId } }),
      db.rolePermission.createMany({
        data: permissions.map(({ id }) => ({ roleId, permissionId: id })),
      }),
    ]);
  }
  console.log(`Synced ${Object.keys(PERMISSIONS).length} permissions and ${Object.keys(ROLES).length} roles`);
}

/**
 * Create the user if missing and always (re)assign the role.
 * An existing user's password changes only when one is given explicitly.
 */
async function seedUser(user: { name: string; email: string; role: RoleName; password?: string }) {
  const email = user.email.trim().toLowerCase();
  const role = await db.role.findUniqueOrThrow({ where: { name: user.role }, select: { id: true } });
  const existing = await db.user.findUnique({ where: { email }, select: { id: true } });

  if (existing) {
    await db.user.update({
      where: { email },
      data: {
        roleId: role.id,
        ...(user.password && { passwordHash: await hashPassword(user.password), isActive: true }),
      },
    });
    console.log(`  ${email} (${user.role}) — ${user.password ? "password updated" : "password unchanged"}`);
    return;
  }

  const password = user.password ?? randomBytes(9).toString("base64url");
  await db.user.create({
    data: { name: user.name, email, roleId: role.id, passwordHash: await hashPassword(password) },
  });
  console.log(`  ${email} (${user.role}) — created${user.password ? "" : `, password: ${password}`}`);
}

async function main() {
  await syncRolesAndPermissions();

  const demoPassword = envPassword("SEED_DEMO_PASSWORD");
  console.log("Users (generated passwords are shown once):");
  await seedUser({
    name: "مدير النظام",
    email: process.env.SEED_ADMIN_EMAIL ?? "admin@erp.local",
    role: "admin",
    password: envPassword("SEED_ADMIN_PASSWORD"),
  });
  await seedUser({ name: "سارة المحاسبة", email: "accountant@erp.local", role: "accountant", password: demoPassword });
  await seedUser({ name: "خالد أمين المخزن", email: "storekeeper@erp.local", role: "storekeeper", password: demoPassword });
  await seedUser({ name: "منى المبيعات", email: "sales@erp.local", role: "sales", password: demoPassword });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
