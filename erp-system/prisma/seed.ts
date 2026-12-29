import "dotenv/config";
import { randomBytes } from "node:crypto";

import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

import { Prisma, PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/auth/password";
import { PERMISSIONS, ROLES, type RoleName } from "../src/lib/auth/permissions";
import { createPurchaseOrder, receivePurchaseOrder } from "../src/lib/purchases/posting";
import { postSalesInvoice } from "../src/lib/sales/posting";
import { postSalesReturn } from "../src/lib/sales/returns";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.");

const db = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url }) });

/** An empty or missing value counts as "not set". */
function envPassword(name: string) {
  const value = process.env[name]?.trim() || undefined;
  if (value && value.length < 8) throw new Error(`${name} must be at least 8 characters.`);
  return value;
}

/**
 * Sync the permission catalog and the built-in roles from src/lib/auth/permissions.ts.
 * - Every permission in the catalog exists in the database.
 * - "admin" always gets every permission (it is locked in the UI).
 * - Other built-in roles get their default permissions only when they are
 *   first created: later edits made in the role editor are kept.
 */
async function syncRolesAndPermissions() {
  for (const [key, description] of Object.entries(PERMISSIONS)) {
    await db.permission.upsert({ where: { key }, update: { description }, create: { key, description } });
  }

  let created = 0;
  for (const [name, role] of Object.entries(ROLES)) {
    const existing = await db.role.findUnique({ where: { name }, select: { id: true } });
    if (existing && name !== "admin") continue;

    const { id: roleId } =
      existing ?? (await db.role.create({ data: { name, description: role.label }, select: { id: true } }));
    if (!existing) created += 1;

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
  console.log(`Synced ${Object.keys(PERMISSIONS).length} permissions; ${created} new built-in roles; admin has all permissions`);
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

const DEMO_CATEGORIES = ["أجهزة كمبيوتر", "إكسسوارات", "شبكات", "طابعات وأحبار"];

// [sku, name, category, cost, sell, stock, reorderLevel]
const DEMO_PRODUCTS: [string, string, string, string, string, number, number][] = [
  ["LAP-001", "لابتوب Dell Latitude 5440", "أجهزة كمبيوتر", "2800.00", "3350.00", 12, 5],
  ["LAP-002", "لابتوب HP ProBook 450", "أجهزة كمبيوتر", "2500.00", "2990.00", 3, 5],
  ["MON-001", "شاشة Samsung 24 بوصة", "أجهزة كمبيوتر", "420.00", "549.00", 18, 6],
  ["ACC-001", "ماوس لاسلكي Logitech", "إكسسوارات", "45.00", "69.00", 60, 20],
  ["ACC-002", "لوحة مفاتيح عربي/إنجليزي", "إكسسوارات", "55.00", "85.00", 8, 15],
  ["ACC-003", "سماعة رأس USB", "إكسسوارات", "70.00", "110.00", 25, 10],
  ["NET-001", "راوتر TP-Link AX1500", "شبكات", "180.00", "245.00", 9, 4],
  ["NET-002", "كابل شبكة Cat6 (305م)", "شبكات", "310.00", "399.00", 2, 3],
  ["PRN-001", "طابعة HP LaserJet M111", "طابعات وأحبار", "390.00", "489.00", 6, 2],
  ["PRN-002", "حبر HP 150A أسود", "طابعات وأحبار", "95.00", "139.00", 0, 10],
];

/** Demo categories and products; existing products are left untouched. */
async function seedInventory() {
  const admin = await db.user.findFirst({ where: { role: { name: "admin" } }, select: { id: true } });

  for (const name of DEMO_CATEGORIES) {
    await db.category.upsert({ where: { name }, update: {}, create: { name } });
  }

  let created = 0;
  for (const [sku, name, categoryName, cost, sell, stock, reorderLevel] of DEMO_PRODUCTS) {
    if (await db.product.findUnique({ where: { sku }, select: { id: true } })) continue;
    const category = await db.category.findUniqueOrThrow({ where: { name: categoryName } });

    await db.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          sku,
          name,
          categoryId: category.id,
          costPrice: new Prisma.Decimal(cost),
          sellPrice: new Prisma.Decimal(sell),
          stock,
          reorderLevel,
        },
      });
      if (stock > 0) {
        await tx.stockMovement.create({
          data: {
            productId: product.id,
            type: "ADJUST",
            qty: stock,
            balanceAfter: stock,
            note: "رصيد افتتاحي",
            userId: admin?.id,
          },
        });
      }
    });
    created += 1;
  }
  console.log(`Inventory: ${DEMO_CATEGORIES.length} categories, ${created} new products`);
}

const DEMO_CUSTOMERS: [string, string | null, string | null][] = [
  ["شركة النور للتجارة", "+966 11 222 3344", "info@alnoor.example"],
  ["مؤسسة الأفق", "+966 55 123 4567", null],
  ["أحمد محمد", "0501234567", null],
  ["مدرسة المستقبل", "+966 12 333 4455", "it@future-school.example"],
  ["عميل نقدي", null, null],
];

/** Demo customers and, only on an empty database, a few sample invoices. */
async function seedSales() {
  for (const [name, phone, email] of DEMO_CUSTOMERS) {
    const exists = await db.customer.findFirst({ where: { name }, select: { id: true } });
    if (!exists) await db.customer.create({ data: { name, phone, email } });
  }

  if ((await db.salesInvoice.count()) > 0) {
    console.log(`Sales: ${DEMO_CUSTOMERS.length} customers, invoices already exist`);
    return;
  }

  const sales = await db.user.findUnique({ where: { email: "sales@erp.local" }, select: { id: true } });
  const customer = (name: string) => db.customer.findFirstOrThrow({ where: { name }, select: { id: true } });
  const product = (sku: string) => db.product.findUniqueOrThrow({ where: { sku }, select: { id: true } });

  // Uses the same posting logic as the app, so stock and movements stay consistent.
  const samples: [string, [string, number][], number][] = [
    ["شركة النور للتجارة", [["LAP-001", 2], ["ACC-001", 5]], 5000],
    ["مدرسة المستقبل", [["MON-001", 3], ["ACC-003", 4]], 0],
    ["أحمد محمد", [["ACC-001", 1]], 0],
  ];
  for (const [customerName, lines, discountCents] of samples) {
    await postSalesInvoice(db, {
      customerId: (await customer(customerName)).id,
      items: await Promise.all(lines.map(async ([sku, qty]) => ({ productId: (await product(sku)).id, qty }))),
      discountCents,
      userId: sales?.id,
    });
  }
  console.log(`Sales: ${DEMO_CUSTOMERS.length} customers, ${samples.length} sample invoices`);
}

const DEMO_SUPPLIERS: [string, string | null, string | null][] = [
  ["شركة التقنية الحديثة للتوزيع", "+966 11 555 1000", "sales@moderntech.example"],
  ["مؤسسة الشبكات المتقدمة", "+966 12 444 2000", null],
  ["مستلزمات المكاتب المتحدة", "+966 13 333 3000", "orders@united-office.example"],
];

/** Demo suppliers and, only on an empty database, one received and one open order. */
async function seedPurchases() {
  for (const [name, phone, email] of DEMO_SUPPLIERS) {
    const exists = await db.supplier.findFirst({ where: { name }, select: { id: true } });
    if (!exists) await db.supplier.create({ data: { name, phone, email } });
  }

  if ((await db.purchaseOrder.count()) > 0) {
    console.log(`Purchases: ${DEMO_SUPPLIERS.length} suppliers, orders already exist`);
    return;
  }

  const keeper = await db.user.findUnique({ where: { email: "storekeeper@erp.local" }, select: { id: true } });
  const admin = await db.user.findFirst({ where: { role: { name: "admin" } }, select: { id: true } });
  const supplier = (name: string) => db.supplier.findFirstOrThrow({ where: { name }, select: { id: true } });
  const product = (sku: string) => db.product.findUniqueOrThrow({ where: { sku }, select: { id: true } });

  // Received: restocks the out-of-stock ink and the low network cable.
  const received = await createPurchaseOrder(db, {
    supplierId: (await supplier("مستلزمات المكاتب المتحدة")).id,
    items: [{ productId: (await product("PRN-002")).id, qty: 30, unitCost: "92.00" }],
    userId: admin?.id,
  });
  await receivePurchaseOrder(db, { id: received.id, updateCost: true, userId: keeper?.id });

  // Open: waiting to be received (try it from the UI).
  await createPurchaseOrder(db, {
    supplierId: (await supplier("شركة التقنية الحديثة للتوزيع")).id,
    items: [
      { productId: (await product("LAP-002")).id, qty: 10, unitCost: "2450.00" },
      { productId: (await product("ACC-002")).id, qty: 40, unitCost: "52.50" },
    ],
    note: "طلب شهري",
    userId: admin?.id,
  });
  console.log(`Purchases: ${DEMO_SUPPLIERS.length} suppliers, 1 received + 1 open order`);
}

/**
 * About two months of sales history so the dashboard has something to show.
 * Runs once (skipped when invoices older than a week exist). Stock comes from a
 * backdated received purchase order, so stock and movements stay consistent.
 */
async function seedHistory() {
  const DAY = 24 * 60 * 60 * 1000;
  const weekAgo = new Date(Date.now() - 7 * DAY);
  if (await db.salesInvoice.findFirst({ where: { date: { lt: weekAgo } }, select: { id: true } })) {
    console.log("History: already present");
    return;
  }

  const skus = ["LAP-001", "MON-001", "ACC-001", "ACC-003", "NET-001"];
  const products = await db.product.findMany({ where: { sku: { in: skus } }, select: { id: true, costPrice: true } });
  const supplier = await db.supplier.findFirstOrThrow({ select: { id: true } });
  const keeper = await db.user.findUnique({ where: { email: "storekeeper@erp.local" }, select: { id: true } });
  const sales = await db.user.findUnique({ where: { email: "sales@erp.local" }, select: { id: true } });
  const customers = await db.customer.findMany({ select: { id: true }, orderBy: { id: "asc" } });

  const restock = await createPurchaseOrder(db, {
    supplierId: supplier.id,
    items: products.map((p) => ({ productId: p.id, qty: 40, unitCost: p.costPrice.toFixed(2) })),
    note: "مخزون افتتاحي للتاريخ التجريبي",
    date: new Date(Date.now() - 75 * DAY),
  });
  await receivePurchaseOrder(db, { id: restock.id, updateCost: false, userId: keeper?.id, date: new Date(Date.now() - 74 * DAY) });

  // Deterministic "random" so every seed produces the same history.
  let state = 42;
  const next = (n: number) => {
    state = (state * 1103515245 + 12345) % 2 ** 31;
    return state % n;
  };
  let created = 0;
  for (let daysAgo = 70; daysAgo >= 1; daysAgo -= 1 + next(3)) {
    const lines = Array.from({ length: 1 + next(2) }, () => ({ productId: products[next(products.length)].id, qty: 1 + next(3) }));
    await postSalesInvoice(db, {
      customerId: customers[next(customers.length)].id,
      items: lines,
      discountCents: next(4) === 0 ? 2500 : 0,
      userId: sales?.id,
      date: new Date(Date.now() - daysAgo * DAY + next(8) * 60 * 60 * 1000),
    });
    created += 1;
  }
  console.log(`History: ${created} invoices over the last 70 days`);
}

/** Two sample returns (one restocked, one written off), only when none exist. */
async function seedReturns() {
  if ((await db.salesReturn.count()) > 0) {
    console.log("Returns: already present");
    return;
  }
  const admin = await db.user.findFirst({ where: { role: { name: "admin" } }, select: { id: true } });
  // Oldest invoices with at least 2 units on their first line.
  const invoices = await db.salesInvoice.findMany({
    orderBy: { id: "asc" },
    take: 2,
    where: { items: { some: { qty: { gte: 2 } } } },
    include: { items: { where: { qty: { gte: 2 } }, take: 1 } },
  });
  const [first, second] = invoices;
  if (first) {
    await postSalesReturn(db, {
      invoiceId: first.id,
      items: [{ salesItemId: first.items[0].id, qty: 1 }],
      reason: "العميل غيّر رأيه",
      restock: true,
      userId: admin?.id,
    });
  }
  if (second) {
    await postSalesReturn(db, {
      invoiceId: second.id,
      items: [{ salesItemId: second.items[0].id, qty: 1 }],
      reason: "تالف أثناء الشحن",
      restock: false,
      userId: admin?.id,
    });
  }
  console.log(`Returns: ${invoices.length} sample returns`);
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

  await seedInventory();
  await seedSales();
  await seedPurchases();
  await seedHistory();
  await seedReturns();
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
