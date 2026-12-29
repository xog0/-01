/**
 * Refund math for sales returns, in integer cents.
 *
 * An invoice discount is shared across its lines, so each returned line is
 * refunded at  unitPrice × qty × (invoice total / invoice subtotal).
 * Rounding could leave a cent over or under; the return that completes the
 * invoice absorbs that difference so the refunds add up to the total exactly.
 */
export type ReturnLine = { salesItemId: number; qty: number; unitPriceCents: number };

export function calculateRefund(
  lines: ReturnLine[],
  invoice: { subtotalCents: number; totalCents: number },
  closing: { completesInvoice: boolean; previouslyRefundedCents: number },
) {
  const ratio = (cents: number) =>
    invoice.subtotalCents === 0 ? 0 : Math.round((cents * invoice.totalCents) / invoice.subtotalCents);

  const priced = lines.map((l) => ({ ...l, refundCents: ratio(l.unitPriceCents * l.qty) }));

  if (closing.completesInvoice && priced.length > 0) {
    const target = invoice.totalCents - closing.previouslyRefundedCents;
    const sum = priced.reduce((s, l) => s + l.refundCents, 0);
    priced[priced.length - 1].refundCents += target - sum;
  }

  return { lines: priced, totalCents: priced.reduce((s, l) => s + l.refundCents, 0) };
}

/** Combines requested lines for the same invoice line. */
export function mergeReturnLines(lines: { salesItemId: number; qty: number }[]) {
  const byLine = new Map<number, number>();
  for (const { salesItemId, qty } of lines) byLine.set(salesItemId, (byLine.get(salesItemId) ?? 0) + qty);
  return [...byLine].map(([salesItemId, qty]) => ({ salesItemId, qty }));
}
