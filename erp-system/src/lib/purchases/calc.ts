import { toCents } from "@/lib/money";

export type PurchaseLineInput = { productId: number; qty: number; unitCost: string };

/**
 * Totals for a purchase order, in cents. Unlike sales, the unit cost is typed
 * by the user (it is what the supplier charges).
 */
export function calculatePurchase(lines: PurchaseLineInput[]) {
  const priced = lines.map((line) => {
    const unitCostCents = toCents(line.unitCost);
    return { ...line, unitCostCents, lineTotalCents: unitCostCents * line.qty };
  });
  return { lines: priced, totalCents: priced.reduce((sum, l) => sum + l.lineTotalCents, 0) };
}

/** The same product may appear only once in an order (its cost could differ per line). */
export function findDuplicateProduct(lines: { productId: number }[]) {
  const seen = new Set<number>();
  for (const { productId } of lines) {
    if (seen.has(productId)) return productId;
    seen.add(productId);
  }
  return null;
}
