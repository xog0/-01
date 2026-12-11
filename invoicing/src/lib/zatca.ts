// ZATCA المرحلة الأولى — رمز QR بصيغة TLV مُرمَّزة Base64.
// قاعدة البيانات تولّد الحمولة عند الإصدار (zatca_tlv)؛ هذه الدوال للتحقق والاختبار.

export interface ZatcaFields {
  sellerName: string;
  vatNumber: string;
  timestamp: string; // ISO 8601 مثل 2026-12-11T10:30:00Z
  total: string; // شامل الضريبة "1150.00"
  vatTotal: string; // "150.00"
}

export function encodeTlv(fields: ZatcaFields): string {
  const values = [fields.sellerName, fields.vatNumber, fields.timestamp, fields.total, fields.vatTotal];
  const parts: Buffer[] = [];
  values.forEach((value, i) => {
    const bytes = Buffer.from(value, "utf8");
    if (bytes.length > 255) throw new Error(`TLV value too long for tag ${i + 1}`);
    parts.push(Buffer.from([i + 1, bytes.length]), bytes);
  });
  return Buffer.concat(parts).toString("base64");
}

export function decodeTlv(base64: string): Record<number, string> {
  const buf = Buffer.from(base64, "base64");
  const out: Record<number, string> = {};
  let i = 0;
  while (i < buf.length) {
    const tag = buf[i];
    const len = buf[i + 1];
    out[tag] = buf.subarray(i + 2, i + 2 + len).toString("utf8");
    i += 2 + len;
  }
  return out;
}
