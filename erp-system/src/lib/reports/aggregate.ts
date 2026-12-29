import { toCents } from "@/lib/money";
import { dayKey, lastDays, lastMonths, monthKey } from "@/lib/reports/time";

type InvoiceRow = { id: number; date: Date; total: { toString(): string }; customerId: number };
/** A sales return: subtracted from sales on the day it happened. */
type ReturnRow = { date: Date; total: { toString(): string }; customerId: number };
export type SeriesPoint = { key: string; valueCents: number; count: number };

/**
 * Net sales: invoices minus returns, into this/previous month totals and
 * daily + monthly series (all in cents). `count` counts invoices only.
 */
export function summarizeSales(invoices: InvoiceRow[], now: Date, timeZone: string, returns: ReturnRow[] = []) {
  const days = lastDays(now, 30, timeZone);
  const months = lastMonths(now, 12, timeZone);
  const thisMonth = months[months.length - 1];
  const previousMonth = months[months.length - 2];

  const daily = new Map(days.map((k) => [k, { key: k, valueCents: 0, count: 0 }]));
  const monthly = new Map(months.map((k) => [k, { key: k, valueCents: 0, count: 0 }]));
  const thisMonthIds: number[] = [];

  for (const inv of invoices) {
    const cents = toCents(inv.total);
    const d = daily.get(dayKey(inv.date, timeZone));
    if (d) {
      d.valueCents += cents;
      d.count += 1;
    }
    const mk = monthKey(inv.date, timeZone);
    const m = monthly.get(mk);
    if (m) {
      m.valueCents += cents;
      m.count += 1;
    }
    if (mk === thisMonth) thisMonthIds.push(inv.id);
  }

  let thisMonthReturnsCents = 0;
  for (const ret of returns) {
    const cents = toCents(ret.total);
    const d = daily.get(dayKey(ret.date, timeZone));
    if (d) d.valueCents -= cents;
    const mk = monthKey(ret.date, timeZone);
    const m = monthly.get(mk);
    if (m) m.valueCents -= cents;
    if (mk === thisMonth) thisMonthReturnsCents += cents;
  }

  const current = monthly.get(thisMonth)!;
  const previous = monthly.get(previousMonth)!;
  return {
    thisMonth: { key: thisMonth, totalCents: current.valueCents, count: current.count, returnsCents: thisMonthReturnsCents },
    previousMonth: { key: previousMonth, totalCents: previous.valueCents, count: previous.count },
    today: daily.get(days[days.length - 1])!,
    daily: [...daily.values()],
    monthly: [...monthly.values()],
    thisMonthIds,
  };
}

/** Ranks customers by net spend (invoices minus their returns). */
export function rankCustomers(invoices: InvoiceRow[], limit = 10, returns: ReturnRow[] = []) {
  const byCustomer = new Map<number, { customerId: number; totalCents: number; count: number; lastDate: Date }>();
  for (const inv of invoices) {
    const row = byCustomer.get(inv.customerId) ?? { customerId: inv.customerId, totalCents: 0, count: 0, lastDate: inv.date };
    row.totalCents += toCents(inv.total);
    row.count += 1;
    if (inv.date > row.lastDate) row.lastDate = inv.date;
    byCustomer.set(inv.customerId, row);
  }
  for (const ret of returns) {
    const row = byCustomer.get(ret.customerId);
    if (row) row.totalCents -= toCents(ret.total);
  }
  return [...byCustomer.values()].sort((a, b) => b.totalCents - a.totalCents).slice(0, limit);
}

/**
 * Suggested reorder quantity: bring stock up to twice the reorder level,
 * counting goods already on open purchase orders.
 */
export function suggestedOrderQty(stock: number, reorderLevel: number, incoming: number) {
  return Math.max(0, reorderLevel * 2 - stock - incoming);
}
