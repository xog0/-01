// حساب البنود والمجاميع — نسخة مطابقة لدالة calc_line في قاعدة البيانات
// (قاعدة البيانات هي مصدر الحقيقة، وهذه للمعاينة الفورية في الواجهة).

export interface LineInput {
  quantity: number;
  unit_price: number;
  discount_percent?: number;
  vat_rate?: number;
}

export interface LineResult {
  line_subtotal: number;
  discount_amount: number;
  net_amount: number;
  vat_amount: number;
  line_total: number;
}

export interface Totals {
  subtotal: number;
  discount_total: number;
  taxable_amount: number;
  vat_total: number;
  total: number;
}

export const VAT_RATE = 15;

/** تقريب لأقرب هللة بنمط PostgreSQL round() (نصف بعيدًا عن الصفر) */
export function round2(value: number): number {
  const sign = value < 0 ? -1 : 1;
  return (sign * Math.round(Math.abs(value) * 100 + 1e-9)) / 100;
}

export function calcLine(line: LineInput): LineResult {
  const qty = Number(line.quantity) || 0;
  const price = Number(line.unit_price) || 0;
  const discountPct = Number(line.discount_percent ?? 0) || 0;
  const vatRate = Number(line.vat_rate ?? VAT_RATE);

  const line_subtotal = round2(qty * price);
  const discount_amount = round2((line_subtotal * discountPct) / 100);
  const net_amount = round2(line_subtotal - discount_amount);
  const vat_amount = round2((net_amount * vatRate) / 100);
  const line_total = round2(net_amount + vat_amount);
  return { line_subtotal, discount_amount, net_amount, vat_amount, line_total };
}

export function calcTotals(lines: LineInput[]): Totals {
  const t: Totals = { subtotal: 0, discount_total: 0, taxable_amount: 0, vat_total: 0, total: 0 };
  for (const l of lines) {
    const r = calcLine(l);
    t.subtotal += r.line_subtotal;
    t.discount_total += r.discount_amount;
    t.taxable_amount += r.net_amount;
    t.vat_total += r.vat_amount;
    t.total += r.line_total;
  }
  return {
    subtotal: round2(t.subtotal),
    discount_total: round2(t.discount_total),
    taxable_amount: round2(t.taxable_amount),
    vat_total: round2(t.vat_total),
    total: round2(t.total),
  };
}
