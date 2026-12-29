/** Integration tests for sales returns on a real temporary database. */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";

import { Prisma } from "@/generated/prisma/client";
import { createTestDb } from "@/lib/testing/test-db";
import { postSalesInvoice } from "./posting";
import { postSalesReturn, ReturnError } from "./returns";
import { calculateRefund } from "./returns-calc";

const { db, cleanup } = createTestDb();
let ids: { customer: number; a: number; b: number };

before(async () => {
  const category = await db.category.create({ data: { name: "عام" } });
  const product = (sku: string, price: string) =>
    db.product.create({
      data: {
        sku,
        name: sku,
        categoryId: category.id,
        costPrice: new Prisma.Decimal("1"),
        sellPrice: new Prisma.Decimal(price),
        stock: 100,
      },
    });
  ids = {
    customer: (await db.customer.create({ data: { name: "عميل" } })).id,
    a: (await product("A", "33.33")).id,
    b: (await product("B", "10.00")).id,
  };
});
after(cleanup);

const stock = async (id: number) => (await db.product.findUniqueOrThrow({ where: { id } })).stock;
const lines = (invoiceId: number) => db.salesItem.findMany({ where: { invoiceId }, orderBy: { id: "asc" } });

test("refund math shares the discount and closes exactly", () => {
  // subtotal 100.00, total 90.00 (10% discount)
  const inv = { subtotalCents: 10000, totalCents: 9000 };
  const part = calculateRefund([{ salesItemId: 1, qty: 1, unitPriceCents: 3333 }], inv, { completesInvoice: false, previouslyRefundedCents: 0 });
  assert.equal(part.totalCents, 3000); // 33.33 × 0.9 = 29.997 → 30.00
  const rest = calculateRefund([{ salesItemId: 1, qty: 2, unitPriceCents: 3333 }, { salesItemId: 2, qty: 1, unitPriceCents: 1 }], inv, {
    completesInvoice: true,
    previouslyRefundedCents: 3000,
  });
  assert.equal(part.totalCents + rest.totalCents, 9000, "all refunds add up to the invoice total");
});

test("partial return restocks and records IN movements linked to the return", async () => {
  const inv = await postSalesInvoice(db, {
    customerId: ids.customer,
    items: [{ productId: ids.a, qty: 3 }, { productId: ids.b, qty: 2 }],
    discountCents: 0,
  });
  const [la] = await lines(inv.id);
  const before = await stock(ids.a);

  const ret = await postSalesReturn(db, { invoiceId: inv.id, items: [{ salesItemId: la.id, qty: 1 }], reason: "عيب مصنعي", restock: true });
  assert.equal(ret.number, "RET-000001");
  assert.equal(ret.total.toFixed(2), "33.33");
  assert.equal(await stock(ids.a), before + 1);
  const mv = await db.stockMovement.findMany({ where: { refType: "sales_return", refId: ret.id } });
  assert.equal(mv.length, 1);
  assert.equal(mv[0].type, "IN");
  assert.equal(mv[0].qty, 1);
});

test("cannot return more than sold minus already returned", async () => {
  const inv = await postSalesInvoice(db, { customerId: ids.customer, items: [{ productId: ids.b, qty: 2 }], discountCents: 0 });
  const [lb] = await lines(inv.id);
  await postSalesReturn(db, { invoiceId: inv.id, items: [{ salesItemId: lb.id, qty: 1 }], reason: "x", restock: true });
  const before = await stock(ids.b);
  await assert.rejects(
    postSalesReturn(db, { invoiceId: inv.id, items: [{ salesItemId: lb.id, qty: 2 }], reason: "x", restock: true }),
    (e: unknown) => e instanceof ReturnError && e.message.includes("المتاح 1"),
  );
  assert.equal(await stock(ids.b), before, "nothing changed");
  // the remaining one is still returnable
  await postSalesReturn(db, { invoiceId: inv.id, items: [{ salesItemId: lb.id, qty: 1 }], reason: "x", restock: true });
});

test("lines from another invoice and empty returns are rejected", async () => {
  const inv1 = await postSalesInvoice(db, { customerId: ids.customer, items: [{ productId: ids.b, qty: 1 }], discountCents: 0 });
  const inv2 = await postSalesInvoice(db, { customerId: ids.customer, items: [{ productId: ids.b, qty: 1 }], discountCents: 0 });
  const [foreign] = await lines(inv2.id);
  await assert.rejects(postSalesReturn(db, { invoiceId: inv1.id, items: [{ salesItemId: foreign.id, qty: 1 }], reason: "x", restock: true }), ReturnError);
  await assert.rejects(postSalesReturn(db, { invoiceId: inv1.id, items: [], reason: "x", restock: true }), ReturnError);
});

test("with a discount, returning everything in pieces refunds exactly the invoice total", async () => {
  const inv = await postSalesInvoice(db, {
    customerId: ids.customer,
    items: [{ productId: ids.a, qty: 3 }, { productId: ids.b, qty: 1 }],
    discountCents: 1001, // subtotal 109.99, total 99.98
  });
  const [la, lb] = await lines(inv.id);
  await postSalesReturn(db, { invoiceId: inv.id, items: [{ salesItemId: la.id, qty: 1 }], reason: "x", restock: true });
  await postSalesReturn(db, { invoiceId: inv.id, items: [{ salesItemId: la.id, qty: 1 }], reason: "x", restock: true });
  await postSalesReturn(db, { invoiceId: inv.id, items: [{ salesItemId: la.id, qty: 1 }, { salesItemId: lb.id, qty: 1 }], reason: "x", restock: true });
  const sum = await db.salesReturn.aggregate({ where: { invoiceId: inv.id }, _sum: { total: true } });
  assert.equal(sum._sum.total?.toFixed(2), inv.total.toFixed(2));
});

test("write-off (no restock) records the return but leaves stock unchanged", async () => {
  const inv = await postSalesInvoice(db, { customerId: ids.customer, items: [{ productId: ids.b, qty: 2 }], discountCents: 0 });
  const [lb] = await lines(inv.id);
  const before = await stock(ids.b);
  const ret = await postSalesReturn(db, { invoiceId: inv.id, items: [{ salesItemId: lb.id, qty: 2 }], reason: "تالف", restock: false });
  assert.equal(await stock(ids.b), before);
  assert.equal(ret.restocked, false);
  assert.equal(await db.stockMovement.count({ where: { refType: "sales_return", refId: ret.id } }), 0);
});

test("invariant: initial stock + sum(movements) == current stock", async () => {
  for (const id of [ids.a, ids.b]) {
    const sum = (await db.stockMovement.aggregate({ where: { productId: id }, _sum: { qty: true } }))._sum.qty ?? 0;
    assert.equal(await stock(id), 100 + sum);
  }
});

test("many partial returns with awkward cents keep working (no float-sum crash)", async () => {
  const inv = await postSalesInvoice(db, {
    customerId: ids.customer,
    items: [{ productId: ids.a, qty: 7 }],
    discountCents: 333, // subtotal 233.31, total 229.98
  });
  const [line] = await lines(inv.id);
  for (let i = 0; i < 7; i++) {
    await postSalesReturn(db, { invoiceId: inv.id, items: [{ salesItemId: line.id, qty: 1 }], reason: "x", restock: true });
  }
  const all = await db.salesReturn.findMany({ where: { invoiceId: inv.id } });
  const totalCents = all.reduce((s, r) => s + Math.round(Number(r.total) * 100), 0);
  assert.equal(totalCents, Math.round(Number(inv.total) * 100), "seven one-by-one returns refund exactly the total");
});
