import { test } from "node:test";
import assert from "node:assert/strict";

import { businessTimeZone, dayKey, lastDays, lastMonths, monthKey, percentChange } from "./time";

// 2026-12-31 22:30 UTC is already 2027-01-01 01:30 in Riyadh (UTC+3).
const lateNewYearsEve = new Date("2026-12-31T22:30:00Z");

test("day and month keys follow the business time zone", () => {
  assert.equal(dayKey(lateNewYearsEve, "UTC"), "2026-12-31");
  assert.equal(dayKey(lateNewYearsEve, "Asia/Riyadh"), "2027-01-01");
  assert.equal(monthKey(lateNewYearsEve, "Asia/Riyadh"), "2027-01");
});

test("last days cross month and year boundaries", () => {
  assert.deepEqual(lastDays(lateNewYearsEve, 3, "Asia/Riyadh"), ["2026-12-30", "2026-12-31", "2027-01-01"]);
  assert.equal(lastDays(new Date("2026-03-01T12:00:00Z"), 2, "UTC")[0], "2026-02-28");
});

test("last months cross the year boundary", () => {
  assert.deepEqual(lastMonths(new Date("2026-02-10T00:00:00Z"), 3, "UTC"), ["2025-12", "2026-01", "2026-02"]);
});

test("invalid or missing time zone falls back to UTC", () => {
  assert.equal(businessTimeZone("Not/AZone"), "UTC");
  assert.equal(businessTimeZone(""), "UTC");
  assert.equal(businessTimeZone("Africa/Cairo"), "Africa/Cairo");
});

test("percent change", () => {
  assert.equal(percentChange(150, 100), 50);
  assert.equal(percentChange(50, 200), -75);
  assert.equal(percentChange(10, 0), null);
});
