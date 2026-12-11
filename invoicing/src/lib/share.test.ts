import { describe, expect, it } from "vitest";
import { normalizePhone, whatsappUrl } from "./share";

describe("share", () => {
  it.each([
    ["0501234567", "966501234567"],
    ["501234567", "966501234567"],
    ["+966 50 123 4567", "966501234567"],
    ["00966501234567", "966501234567"],
    ["966501234567", "966501234567"],
    ["123", null],
    [null, null],
  ])("%s", (input, out) => expect(normalizePhone(input as string | null)).toBe(out));

  it("encodes Arabic text", () => {
    expect(whatsappUrl("966501234567", "مرحبا & أهلا")).toBe(
      "https://wa.me/966501234567?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7%20%26%20%D8%A3%D9%87%D9%84%D8%A7");
  });
});
