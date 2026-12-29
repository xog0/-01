/**
 * A throwaway SQLite database built from the project's migrations,
 * for integration tests of transactional business logic.
 */
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import Database from "better-sqlite3";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

import { PrismaClient } from "@/generated/prisma/client";

export function createTestDb() {
  const dir = mkdtempSync(path.join(tmpdir(), "erp-test-"));
  const file = path.join(dir, "test.db");

  const migrations = path.join(process.cwd(), "prisma", "migrations");
  const sqlite = new Database(file);
  for (const name of readdirSync(migrations).filter((n) => /^\d/.test(n)).sort()) {
    sqlite.exec(readFileSync(path.join(migrations, name, "migration.sql"), "utf8"));
  }
  sqlite.close();

  const db = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: `file:${file}` }) });
  return {
    db,
    async cleanup() {
      await db.$disconnect();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}
