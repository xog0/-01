/** Pure stock rules, shared by server code, UI and tests. */

/** A product needs reordering when its stock is at or below the reorder level. */
export function isLowStock(stock: number, reorderLevel: number) {
  return reorderLevel > 0 && stock <= reorderLevel;
}

/** Signed change needed to go from the recorded stock to the counted one. */
export function adjustmentDelta(currentStock: number, countedQty: number) {
  return countedQty - currentStock;
}
