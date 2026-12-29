import { test } from "node:test";
import assert from "node:assert/strict";

import { fromCents, sqlSumToCents, toCents } from "@/lib/money";
import { calculateInvoice, mergeLines } from "./calc";

test("money converts exactly between text and cents", () => {
  assert.equal(toCents("12.5"), 1250);
  assert.equal(toCents("0.1"), 10);
  assert.equal(toCents("3"), 300);
  assert.equal(fromCents(1250), "12.50");
  assert.equal(fromCents(5), "0.05");
  assert.throws(() => toCents("1.234"));
  assert.throws(() => toCents("abc"));
});

test("database float sums are rounded to the cent", () => {
  assert.equal(sqlSumToCents(506.21999999999997), 50622);
  assert.equal(sqlSumToCents("0.30000000000000004"), 30);
  assert.equal(sqlSumToCents(null), 0);
  assert.throws(() => sqlSumToCents("abc"));
});

test("0.1 + 0.2 style sums stay exact", () => {
  const r = calculateInvoice(
    [{ productId: 1, qty: 1 }, { productId: 2, qty: 1 }],
    new Map([[1, "0.10"], [2, "0.20"]]),
    0,
  );
  assert.equal(fromCents(r.totalCents), "0.30");
});

test("totals: lines, subtotal, discount, total", () => {
  const r = calculateInvoice(
    [{ productId: 1, qty: 3 }, { productId: 2, qty: 1 }],
    new Map([[1, "12.50"], [2, "100"]]),
    toCents("7.5"),
  );
  assert.deepEqual(r.lines.map((l) => l.lineTotalCents), [3750, 10000]);
  assert.equal(r.subtotalCents, 13750);
  assert.equal(r.totalCents, 13000);
  assert.equal(r.discountTooLarge, false);
  assert.equal(calculateInvoice([{ productId: 1, qty: 1 }], new Map([[1, "5"]]), 600).discountTooLarge, true);
});

test("duplicate product lines are merged", () => {
  assert.deepEqual(mergeLines([{ productId: 1, qty: 2 }, { productId: 2, qty: 1 }, { productId: 1, qty: 3 }]), [
    { productId: 1, qty: 5 },
    { productId: 2, qty: 1 },
  ]);
});
