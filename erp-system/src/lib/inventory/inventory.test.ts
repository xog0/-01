import { test } from "node:test";
import assert from "node:assert/strict";

import { adjustStockSchema, createProductSchema, productFiltersSchema } from "./schemas";
import { adjustmentDelta, isLowStock } from "./stock";

test("low stock means at or below the reorder level", () => {
  assert.equal(isLowStock(3, 5), true);
  assert.equal(isLowStock(5, 5), true);
  assert.equal(isLowStock(6, 5), false);
  assert.equal(isLowStock(0, 0), false, "no reorder level means no alert");
});

test("adjustment delta is counted minus recorded", () => {
  assert.equal(adjustmentDelta(10, 7), -3);
  assert.equal(adjustmentDelta(2, 9), 7);
  assert.equal(adjustmentDelta(4, 4), 0);
});

const validProduct = {
  sku: " lap-009 ",
  name: "لابتوب",
  categoryId: "1",
  costPrice: "100.5",
  sellPrice: "150.00",
  reorderLevel: "2",
  initialStock: "5",
};

test("product schema normalizes and coerces", () => {
  const r = createProductSchema.safeParse(validProduct);
  assert.ok(r.success);
  assert.equal(r.data.sku, "LAP-009");
  assert.equal(r.data.initialStock, 5);
});

test("product schema rejects bad money, negative and fractional quantities", () => {
  for (const bad of [
    { costPrice: "-1" },
    { sellPrice: "12.345" },
    { sellPrice: "abc" },
    { initialStock: "-2" },
    { reorderLevel: "1.5" },
    { sku: "bad sku!" },
  ]) {
    assert.equal(createProductSchema.safeParse({ ...validProduct, ...bad }).success, false, JSON.stringify(bad));
  }
});

test("stock adjustment requires a reason", () => {
  assert.equal(adjustStockSchema.safeParse({ productId: "1", countedQty: "3", reason: "" }).success, false);
  assert.ok(adjustStockSchema.safeParse({ productId: "1", countedQty: "0", reason: "تالف" }).success);
});

test("bad filter values are ignored instead of failing the page", () => {
  const filters = productFiltersSchema.parse({ category: "abc", low: "yes" });
  assert.equal(filters.category, undefined);
  assert.equal(filters.low, undefined);
  assert.equal(filters.q, undefined);
});
