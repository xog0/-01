import { toCents } from "@/lib/money";

export type InvoiceLineInput = { productId: number; qty: number };
export type PricedLine = InvoiceLineInput & { unitPriceCents: number; lineTotalCents: number };

/** Combines lines for the same product into one line with the summed quantity. */
export function mergeLines(lines: InvoiceLineInput[]): InvoiceLineInput[] {
  const byProduct = new Map<number, number>();
  for (const { productId, qty } of lines) byProduct.set(productId, (byProduct.get(productId) ?? 0) + qty);
  return [...byProduct].map(([productId, qty]) => ({ productId, qty }));
}

/**
 * Prices each line and computes the totals, all in cents.
 * `prices` maps productId → unit price (taken from the product, never from the client).
 */
export function calculateInvoice(
  lines: InvoiceLineInput[],
  prices: Map<number, string | { toString(): string }>,
  discountCents: number,
) {
  const priced: PricedLine[] = lines.map((line) => {
    const price = prices.get(line.productId);
    if (price === undefined) throw new Error(`No price for product ${line.productId}`);
    const unitPriceCents = toCents(price);
    return { ...line, unitPriceCents, lineTotalCents: unitPriceCents * line.qty };
  });
  const subtotalCents = priced.reduce((sum, l) => sum + l.lineTotalCents, 0);
  return {
    lines: priced,
    subtotalCents,
    discountCents,
    totalCents: subtotalCents - discountCents,
    discountTooLarge: discountCents > subtotalCents,
  };
}
