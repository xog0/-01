import { CURRENCY } from "@/config/app";

const moneyFormat = new Intl.NumberFormat("ar", {
  numberingSystem: "latn",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const currencyFormat = new Intl.NumberFormat("ar", {
  style: "currency",
  currency: CURRENCY,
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

/** Like formatMoney, with the currency symbol, e.g. "2,990.00 ر.س." */
export function formatCurrency(value: number | { toString(): string }) {
  return currencyFormat.format(Number(value.toString()));
}

export function formatQty(value: number) {
  return qtyFormat.format(value);
}

export function formatDateTime(value: Date) {
  return dateFormat.format(value);
}
