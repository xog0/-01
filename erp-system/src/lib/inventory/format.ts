const moneyFormat = new Intl.NumberFormat("ar", {
  numberingSystem: "latn",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const qtyFormat = new Intl.NumberFormat("ar", { numberingSystem: "latn" });
const dateFormat = new Intl.DateTimeFormat("ar", {
  numberingSystem: "latn",
  dateStyle: "medium",
  timeStyle: "short",
});

/** Accepts numbers or Prisma Decimal values (anything with toString). */
export function formatMoney(value: number | { toString(): string }) {
  return moneyFormat.format(Number(value.toString()));
}

export function formatQty(value: number) {
  return qtyFormat.format(value);
}

export function formatDateTime(value: Date) {
  return dateFormat.format(value);
}
