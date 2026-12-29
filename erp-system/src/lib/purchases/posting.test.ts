/** Integration tests for purchase orders on a real temporary database. */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";

import { Prisma } from "@/generated/prisma/client";
import { createTestDb } from "@/lib/testing/test-db";
import { calculatePurchase, findDuplicateProduct } from "./calc";
import { cancelPurchaseOrder, createPurchaseOrder, PurchaseError, receivePurchaseOrder } from "./posting";

const { db, cleanup } = createTestDb();
let ids: { supplier: number; pen: number; ink: number; old: number };

before(async () => {
  const category = await db.category.create({ data: { name: "عام" } });
  const product = (sku: string, cost: string, stock: number, isActive = true) =>
    db.product.create({
      data: {
        sku,
        name: sku,
        categoryId: category.id,
        costPrice: new Prisma.Decimal(cost),
        sellPrice: new Prisma.Decimal("99"),
        stock,
        isActive,
      },
    });
  ids = {
    supplier: (await db.supplier.create({ data: { name: "مورّد" } })).id,
    pen: (await product("PEN", "5.00", 10)).id,
    ink: (await product("INK", "40.00", 0)).id,
    old: (await product("OLD", "1.00", 0, false)).id,
  };
});
after(cleanup);

const product = (id: number) => db.product.findUniqueOrThrow({ where: { id } });

test("calc: totals in cents and duplicate detection", () => {
  const r = calculatePurchase([
    { productId: 1, qty: 3, unitCost: "4.10" },
    { productId: 2, qty: 2, unitCost: "0.2" },
  ]);
  assert.equal(r.totalCents, 1270);
  assert.equal(findDuplicateProduct([{ productId: 1 }, { productId: 2 }, { productId: 1 }]), 1);
  assert.equal(findDuplicateProduct([{ productId: 1 }]), null);
});

test("creating an order does NOT change stock", async () => {
  const order = await createPurchaseOrder(db, {
    supplierId: ids.supplier,
    items: [{ productId: ids.pen, qty: 20, unitCost: "4.50" }],
  });
  assert.equal(order.number, "PO-000001");
  assert.equal(order.status, "OPEN");
  assert.equal(order.total.toFixed(2), "90.00");
  assert.equal((await product(ids.pen)).stock, 10);
  assert.equal(await db.stockMovement.count(), 0);
});

test("receiving adds stock, records IN movements and can update the cost", async () => {
  const order = await createPurchaseOrder(db, {
    supplierId: ids.supplier,
    items: [
      { productId: ids.pen, qty: 5, unitCost: "4.80" },
      { productId: ids.ink, qty: 3, unitCost: "38.25" },
    ],
  });
  await receivePurchaseOrder(db, { id: order.id, updateCost: true });

  const pen = await product(ids.pen);
  const ink = await product(ids.ink);
  assert.equal(pen.stock, 15);
  assert.equal(ink.stock, 3);
  assert.equal(pen.costPrice.toFixed(2), "4.80");
  assert.equal(ink.costPrice.toFixed(2), "38.25");

  const movements = await db.stockMovement.findMany({ where: { refType: "purchase_order", refId: order.id } });
  assert.equal(movements.length, 2);
  assert.ok(movements.every((m) => m.type === "IN" && m.qty > 0));

  const saved = await db.purchaseOrder.findUniqueOrThrow({ where: { id: order.id } });
  assert.equal(saved.status, "RECEIVED");
  assert.ok(saved.receivedAt);
});

test("receiving without updateCost keeps the product cost", async () => {
  const order = await createPurchaseOrder(db, {
    supplierId: ids.supplier,
    items: [{ productId: ids.pen, qty: 1, unitCost: "9.99" }],
  });
  await receivePurchaseOrder(db, { id: order.id, updateCost: false });
  assert.equal((await product(ids.pen)).costPrice.toFixed(2), "4.80");
});

test("an order cannot be received twice", async () => {
  const order = await createPurchaseOrder(db, {
    supplierId: ids.supplier,
    items: [{ productId: ids.ink, qty: 2, unitCost: "38" }],
  });
  await receivePurchaseOrder(db, { id: order.id, updateCost: false });
  const stock = (await product(ids.ink)).stock;
  await assert.rejects(receivePurchaseOrder(db, { id: order.id, updateCost: false }), PurchaseError);
  assert.equal((await product(ids.ink)).stock, stock, "stock not added twice");
});

test("cancelled orders cannot be received; received ones cannot be cancelled", async () => {
  const order = await createPurchaseOrder(db, {
    supplierId: ids.supplier,
    items: [{ productId: ids.pen, qty: 100, unitCost: "1" }],
  });
  await cancelPurchaseOrder(db, order.id);
  await assert.rejects(receivePurchaseOrder(db, { id: order.id, updateCost: false }), PurchaseError);

  const received = await db.purchaseOrder.findFirstOrThrow({ where: { status: "RECEIVED" } });
  await assert.rejects(cancelPurchaseOrder(db, received.id), PurchaseError);
});

test("invalid orders are rejected: duplicates, inactive products, unknown supplier", async () => {
  await assert.rejects(
    createPurchaseOrder(db, {
      supplierId: ids.supplier,
      items: [{ productId: ids.pen, qty: 1, unitCost: "1" }, { productId: ids.pen, qty: 2, unitCost: "2" }],
    }),
    PurchaseError,
  );
  await assert.rejects(
    createPurchaseOrder(db, { supplierId: ids.supplier, items: [{ productId: ids.old, qty: 1, unitCost: "1" }] }),
    PurchaseError,
  );
  await assert.rejects(
    createPurchaseOrder(db, { supplierId: 9999, items: [{ productId: ids.pen, qty: 1, unitCost: "1" }] }),
    PurchaseError,
  );
});

test("invariant: initial stock + sum(movements) == current stock", async () => {
  for (const [id, start] of [[ids.pen, 10], [ids.ink, 0]] as const) {
    const sum = (await db.stockMovement.aggregate({ where: { productId: id }, _sum: { qty: true } }))._sum.qty ?? 0;
    assert.equal((await product(id)).stock, start + sum);
  }
});
