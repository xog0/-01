import "dotenv/config";
import { randomBytes } from "node:crypto";

import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/auth/password";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.");

const db = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url }) });

async function seedAdmin() {
  const email = (process.env.SEED_ADMIN_EMAIL ?? "admin@erp.local").trim().toLowerCase();
  // An empty value counts as "not set".
  const envPassword = process.env.SEED_ADMIN_PASSWORD?.trim() || undefined;

  if (envPassword && envPassword.length < 8) {
    throw new Error("SEED_ADMIN_PASSWORD must be at least 8 characters.");
  }

  const existing = await db.user.findUnique({ where: { email } });

  // Keep an existing admin's password unless a new one is given explicitly.
  if (existing && !envPassword) {
    console.log(`Admin already exists: ${email} (password unchanged)`);
    return;
  }

  const password = envPassword ?? randomBytes(9).toString("base64url");
  const passwordHash = await hashPassword(password);

  await db.user.upsert({
    where: { email },
    update: { passwordHash, isActive: true },
    create: { name: "مدير النظام", email, passwordHash },
  });

  console.log(`Admin ready: ${email}`);
  if (!envPassword) {
    console.log(`Generated password (shown once): ${password}`);
  }
}

seedAdmin()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
