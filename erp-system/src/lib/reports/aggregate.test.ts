import { test } from "node:test";
import assert from "node:assert/strict";

import { rankCustomers, suggestedOrderQty, summarizeSales } from "./aggregate";

const now = new Date("2026-12-29T12:00:00Z");
const inv = (id: number, iso: string, total: string, customerId = 1) => ({ id, date: new Date(iso), total, customerId });

test("summarizeSales: this month, previous month, today, series", () => {
  const s = summarizeSales(
    [
      inv(1, "2026-12-29T08:00:00Z", "100.50"),
      inv(2, "2026-12-01T00:30:00Z", "50"),
      inv(3, "2026-11-15T10:00:00Z", "200"),
      inv(4, "2025-01-01T10:00:00Z", "999"), // outside the 12-month window
    ],
    now,
    "UTC",
  );
  assert.equal(s.thisMonth.totalCents, 15050);
  assert.equal(s.thisMonth.count, 2);
  assert.equal(s.previousMonth.totalCents, 20000);
  assert.equal(s.today.valueCents, 10050);
  assert.equal(s.daily.length, 30);
  assert.equal(s.monthly.length, 12);
  assert.deepEqual(s.thisMonthIds.sort(), [1, 2]);
});

test("summarizeSales: an invoice late on Nov 30 UTC belongs to December in Riyadh", () => {
  const s = summarizeSales([inv(1, "2026-11-30T22:00:00Z", "10")], now, "Asia/Riyadh");
  assert.equal(s.thisMonth.totalCents, 1000);
  assert.equal(s.previousMonth.totalCents, 0);
});

test("returns are subtracted on the day they happen (net sales)", () => {
  const s = summarizeSales(
    [inv(1, "2026-11-20T10:00:00Z", "300")],
    now,
    "UTC",
    [{ date: new Date("2026-12-29T09:00:00Z"), total: "100", customerId: 1 }],
  );
  assert.equal(s.previousMonth.totalCents, 30000, "November keeps its sale");
  assert.equal(s.thisMonth.totalCents, -10000, "December carries the refund");
  assert.equal(s.thisMonth.returnsCents, 10000);
  assert.equal(s.thisMonth.count, 0);
  assert.equal(s.today.valueCents, -10000);
});

test("rankCustomers subtracts returns", () => {
  const ranked = rankCustomers(
    [inv(1, "2026-12-01T00:00:00Z", "100", 7), inv(2, "2026-12-02T00:00:00Z", "80", 8)],
    10,
    [{ date: new Date("2026-12-03T00:00:00Z"), total: "40", customerId: 7 }],
  );
  assert.deepEqual(ranked.map((r) => [r.customerId, r.totalCents]), [[8, 8000], [7, 6000]]);
});

test("rankCustomers orders by total and counts invoices", () => {
  const ranked = rankCustomers([
    inv(1, "2026-12-01T00:00:00Z", "10", 7),
    inv(2, "2026-12-05T00:00:00Z", "300", 8),
    inv(3, "2026-12-09T00:00:00Z", "15", 7),
  ]);
  assert.deepEqual(ranked.map((r) => [r.customerId, r.totalCents, r.count]), [[8, 30000, 1], [7, 2500, 2]]);
  assert.equal(ranked[1].lastDate.toISOString(), "2026-12-09T00:00:00.000Z");
});

test("suggested order quantity counts incoming goods", () => {
  assert.equal(suggestedOrderQty(3, 5, 0), 7);
  assert.equal(suggestedOrderQty(3, 5, 10), 0);
  assert.equal(suggestedOrderQty(0, 10, 5), 15);
});
