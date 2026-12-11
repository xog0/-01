import { describe, expect, it } from "vitest";
import { periodRange } from "./reports";

describe("periodRange", () => {
  const today = "2026-02-14";
  it("defaults to current month", () => expect(periodRange(undefined, undefined, undefined, today)).toMatchObject({ period: "month", from: "2026-02-01", to: "2026-02-28" }));
  it("last month across year boundary", () => expect(periodRange("last_month", undefined, undefined, "2026-01-10")).toMatchObject({ from: "2025-12-01", to: "2025-12-31" }));
  it("quarter", () => expect(periodRange("quarter", undefined, undefined, today)).toMatchObject({ from: "2026-01-01", to: "2026-03-31" }));
  it("year", () => expect(periodRange("year", undefined, undefined, today)).toMatchObject({ from: "2026-01-01", to: "2026-12-31" }));
  it("custom valid", () => expect(periodRange("custom", "2026-01-05", "2026-01-20", today)).toMatchObject({ period: "custom", from: "2026-01-05", to: "2026-01-20" }));
  it("custom invalid falls back", () => expect(periodRange("custom", "2026-02-20", "2026-01-01", today).period).toBe("month"));
  it("custom rejects garbage", () => expect(periodRange("custom", "x'; drop", "2026-01-01", today).period).toBe("month"));
});
