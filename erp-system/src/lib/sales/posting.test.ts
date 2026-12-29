/**
 * Integration test: runs the real posting code against a fresh SQLite
 * database built from the project's migrations.
 */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import Database from "better-sqlite3";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

import { Prisma, PrismaClient } from "@/generated/prisma/client";
import { postSalesInvoice, SalesError } from "./posting";

const dir = mkdtempSync(path.join(tmpdir(), "erp-sales-test-"));
const file = path.join(dir, "test.db");
let db: PrismaClient;
let ids: { customer: number; pen: number; laptop: number; old: number };

before(async () => {
  const migrations = path.join(process.cwd(), "prisma", "migrations");
  const sqlite = new Database(file);
  for (const name of readdirSync(migrations).filter((n) => /^\d/.test(n)).sort()) {
    sqlite.exec(readFileSync(path.join(migrations, name, "migration.sql"), "utf8"));
  }
  sqlite.close();

  db = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: `file:${file}` }) });
  const category = await db.category.create({ data: { name: "عام" } });
  const product = (sku: string, price: string, stock: number, isActive = true) =>
    db.product.create({
      data: {
        sku,
        name: sku,
        categoryId: category.id,
        costPrice: new Prisma.Decimal("1"),
        sellPrice: new Prisma.Decimal(price),
        stock,
        isActive,
      },
    });
  ids = {
    customer: (await db.customer.create({ data: { name: "أحمد" } })).id,
    pen: (await product("PEN", "12.50", 10)).id,
    laptop: (await product("LAP", "100.00", 2)).id,
    old: (await product("OLD", "5.00", 50, false)).id,
  };
});

after(async () => {
  await db.$disconnect();
  rmSync(dir, { recursive: true, force: true });
});

const stockOf = async (id: number) => (await db.product.findUniqueOrThrow({ where: { id } })).stock;
const counts = async () => ({ invoices: await db.salesInvoice.count(), movements: await db.stockMovement.count() });

test("posting an invoice deducts stock and records OUT movements", async () => {
  const invoice = await postSalesInvoice(db, {
    customerId: ids.customer,
    items: [{ productId: ids.pen, qty: 2 }, { productId: ids.laptop, qty: 1 }],
    discountCents: 500,
  });

  assert.equal(invoice.number, "INV-000001");
  assert.equal(invoice.subtotal.toFixed(2), "125.00");
  assert.equal(invoice.discount.toFixed(2), "5.00");
  assert.equal(invoice.total.toFixed(2), "120.00");
  assert.equal(await stockOf(ids.pen), 8);
  assert.equal(await stockOf(ids.laptop), 1);

  const movements = await db.stockMovement.findMany({ where: { refId: invoice.id, refType: "sales_invoice" } });
  assert.equal(movements.length, 2);
  assert.ok(movements.every((m) => m.type === "OUT" && m.qty < 0));
  assert.deepEqual(movements.map((m) => m.balanceAfter).sort(), [1, 8]);
});

test("same product on two lines is merged into one", async () => {
  const invoice = await postSalesInvoice(db, {
    customerId: ids.customer,
    items: [{ productId: ids.pen, qty: 1 }, { productId: ids.pen, qty: 2 }],
    discountCents: 0,
  });
  const items = await db.salesItem.findMany({ where: { invoiceId: invoice.id } });
  assert.equal(items.length, 1);
  assert.equal(items[0].qty, 3);
  assert.equal(await stockOf(ids.pen), 5);
});

test("insufficient stock: rejected and NOTHING is saved (rollback)", async () => {
  const before = await counts();
  const penBefore = await stockOf(ids.pen);

  await assert.rejects(
    postSalesInvoice(db, {
      customerId: ids.customer,
      items: [{ productId: ids.pen, qty: 1 }, { productId: ids.laptop, qty: 5 }],
      discountCents: 0,
    }),
    (e: unknown) => e instanceof SalesError && e.message.includes("الرصيد غير كافٍ"),
  );

  assert.deepEqual(await counts(), before);
  assert.equal(await stockOf(ids.pen), penBefore, "the valid first line was not deducted either");
});

test("selling exactly the remaining stock is allowed and reaches 0", async () => {
  await postSalesInvoice(db, { customerId: ids.customer, items: [{ productId: ids.laptop, qty: 1 }], discountCents: 0 });
  assert.equal(await stockOf(ids.laptop), 0);
  await assert.rejects(
    postSalesInvoice(db, { customerId: ids.customer, items: [{ productId: ids.laptop, qty: 1 }], discountCents: 0 }),
    SalesError,
  );
});

test("discount larger than the subtotal is rejected", async () => {
  await assert.rejects(
    postSalesInvoice(db, { customerId: ids.customer, items: [{ productId: ids.pen, qty: 1 }], discountCents: 2000 }),
    (e: unknown) => e instanceof SalesError && e.message.includes("الخصم"),
  );
});

test("inactive products and unknown customers are rejected", async () => {
  await assert.rejects(
    postSalesInvoice(db, { customerId: ids.customer, items: [{ productId: ids.old, qty: 1 }], discountCents: 0 }),
    SalesError,
  );
  await assert.rejects(
    postSalesInvoice(db, { customerId: 9999, items: [{ productId: ids.pen, qty: 1 }], discountCents: 0 }),
    SalesError,
  );
});

test("invariant holds: stock == sum(movements) is untouched by sales without opening balances", async () => {
  // Products were created with stock directly (no opening movement), so compare deltas:
  // initial stock + sum(movements) must equal the current stock.
  const initial = new Map([[ids.pen, 10], [ids.laptop, 2], [ids.old, 50]]);
  for (const [id, start] of initial) {
    const sum = (await db.stockMovement.aggregate({ where: { productId: id }, _sum: { qty: true } }))._sum.qty ?? 0;
    assert.equal(await stockOf(id), start + sum);
  }
});
