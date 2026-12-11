import { describe, expect, it } from "vitest";
import { addDays, gregorian, hijri, money } from "./format";

describe("format", () => {
  it("money", () => expect(money(1234.5)).toBe("1,234.50"));
  it("gregorian", () => expect(gregorian("2026-12-11")).toBe("2026-12-11"));
  it("hijri (Umm al-Qura)", () => expect(hijri("2026-12-11")).toMatch(/1448/));
  it("addDays", () => expect(addDays("2026-12-30", 3)).toBe("2027-01-02"));
});
