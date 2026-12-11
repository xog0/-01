import { describe, expect, it } from "vitest";
import { calcLine, calcTotals, round2 } from "./calc";

describe("calc — مطابق لاختبارات قاعدة البيانات", () => {
  it("line with discount", () => {
    expect(calcLine({ quantity: 2, unit_price: 100, discount_percent: 10 })).toEqual({
      line_subtotal: 200, discount_amount: 20, net_amount: 180, vat_amount: 27, line_total: 207,
    });
  });
  it("totals", () => {
    expect(calcTotals([
      { quantity: 2, unit_price: 100, discount_percent: 10 },
      { quantity: 3, unit_price: 33.33 },
    ])).toEqual({ subtotal: 299.99, discount_total: 20, taxable_amount: 279.99, vat_total: 42, total: 321.99 });
  });
  it("zero-rated", () => {
    expect(calcLine({ quantity: 1, unit_price: 50, vat_rate: 0 }).line_total).toBe(50);
  });
  it("rounds half away from zero like PostgreSQL", () => {
    expect(round2(1.005)).toBe(1.01);
    expect(round2(2.675)).toBe(2.68);
    expect(calcLine({ quantity: 1, unit_price: 0.1 }).vat_amount).toBe(0.02); // 0.015 → 0.02
  });
});
