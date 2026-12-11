import { describe, expect, it } from "vitest";
import { decodeTlv, encodeTlv } from "./zatca";

describe("ZATCA TLV", () => {
  it("round-trips Arabic seller name", () => {
    const b64 = encodeTlv({
      sellerName: "شركة الاختبار", vatNumber: "310122393500003",
      timestamp: "2026-12-11T05:48:58Z", total: "321.99", vatTotal: "42.00",
    });
    // نفس الحمولة التي ولّدتها قاعدة البيانات في اختبار 01_documents
    expect(b64).toBe("ARnYtNix2YPYqSDYp9mE2KfYrtiq2KjYp9ixAg8zMTAxMjIzOTM1MDAwMDMDFDIwMjYtMTItMTFUMDU6NDg6NThaBAYzMjEuOTkFBTQyLjAw");
    expect(decodeTlv(b64)).toEqual({
      1: "شركة الاختبار", 2: "310122393500003", 3: "2026-12-11T05:48:58Z", 4: "321.99", 5: "42.00",
    });
  });
});
