import "server-only";

import { db } from "@/lib/db";
import { fromCents, sqlSumToCents } from "@/lib/money";
import { rankCustomers, suggestedOrderQty, summarizeSales } from "@/lib/reports/aggregate";
import { businessTimeZone, dayKey, monthKey } from "@/lib/reports/time";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Invoices since `days` ago (a little extra margin covers time-zone offsets). */
function invoicesSince(days: number | null) {
  return db.salesInvoice.findMany({
    where: days === null ? undefined : { date: { gte: new Date(Date.now() - (days + 2) * DAY_MS) } },
    select: { id: true, date: true, total: true, customerId: true },
  });
}

/** Returns since `days` ago, with the customer of their invoice. */
async function returnsSince(days: number | null) {
  const rows = await db.salesReturn.findMany({
    where: days === null ? undefined : { date: { gte: new Date(Date.now() - (days + 2) * DAY_MS) } },
    select: { id: true, date: true, total: true, invoice: { select: { customerId: true } } },
  });
  return rows.map((r) => ({ id: r.id, date: r.date, total: r.total, customerId: r.invoice.customerId }));
}

export async function getSalesDashboard() {
  const timeZone = businessTimeZone();
  const now = new Date();
  const returns = await returnsSince(400);
  const summary = summarizeSales(await invoicesSince(400), now, timeZone, returns);
  const thisMonthReturnIds = returns.filter((r) => monthKey(r.date, timeZone) === summary.thisMonth.key).map((r) => r.id);

  const [topRows, returnedRows, lowStockCount] = await Promise.all([
    db.salesItem.groupBy({
      by: ["productId"],
      where: { invoiceId: { in: summary.thisMonthIds } },
      _sum: { qty: true, lineTotal: true },
    }),
    db.salesReturnItem.groupBy({
      by: ["productId"],
      where: { returnId: { in: thisMonthReturnIds } },
      _sum: { qty: true, lineTotal: true },
    }),
    countLowStock(),
  ]);
  // Net per product this month: sold minus returned (by the return's date).
  const returned = new Map(returnedRows.map((r) => [r.productId, r]));
  const net = topRows
    .map((r) => {
      const back = returned.get(r.productId);
      return {
        productId: r.productId,
        qty: (r._sum.qty ?? 0) - (back?._sum.qty ?? 0),
        revenueCents: sqlSumToCents(r._sum.lineTotal) - sqlSumToCents(back?._sum.lineTotal),
      };
    })
    .filter((r) => r.qty > 0)
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 5);
  const products = await db.product.findMany({
    where: { id: { in: net.map((r) => r.productId) } },
    select: { id: true, name: true, sku: true },
  });
  const byId = new Map(products.map((p) => [p.id, p]));
  const topProducts = net.map((r) => ({
    product: byId.get(r.productId)!,
    qty: r.qty,
    revenue: fromCents(r.revenueCents),
  }));

  return { ...summary, topProducts, lowStockCount, timeZone };
}

export async function countLowStock() {
  const products = await db.product.findMany({
    where: { isActive: true, reorderLevel: { gt: 0 } },
    select: { stock: true, reorderLevel: true },
  });
  return products.filter((p) => p.stock <= p.reorderLevel).length;
}

export async function getLowStockReport() {
  const products = await db.product.findMany({
    where: { isActive: true, reorderLevel: { gt: 0 } },
    orderBy: { name: "asc" },
    select: {
      id: true,
      sku: true,
      name: true,
      stock: true,
      reorderLevel: true,
      costPrice: true,
      category: { select: { name: true } },
    },
  });
  const low = products.filter((p) => p.stock <= p.reorderLevel);

  // Quantities already ordered (open purchase orders) and not yet received.
  const incomingRows = await db.purchaseItem.groupBy({
    by: ["productId"],
    where: { productId: { in: low.map((p) => p.id) }, order: { status: "OPEN" } },
    _sum: { qty: true },
  });
  const incoming = new Map(incomingRows.map((r) => [r.productId, r._sum.qty ?? 0]));

  return low
    .map((p) => {
      const onOrder = incoming.get(p.id) ?? 0;
      return { ...p, onOrder, suggested: suggestedOrderQty(p.stock, p.reorderLevel, onOrder) };
    })
    .sort((a, b) => a.stock - a.reorderLevel - (b.stock - b.reorderLevel));
}

export type CustomerPeriod = "month" | "year" | "all";

export async function getTopCustomers(period: CustomerPeriod) {
  const timeZone = businessTimeZone();
  const now = new Date();
  const invoices = await invoicesSince(period === "month" ? 32 : period === "year" ? 367 : null);
  const inPeriod =
    period === "month"
      ? invoices.filter((i) => monthKey(i.date, timeZone) === monthKey(now, timeZone))
      : period === "year"
        ? invoices.filter((i) => dayKey(i.date, timeZone).slice(0, 4) === dayKey(now, timeZone).slice(0, 4))
        : invoices;

  const returns = await returnsSince(period === "month" ? 32 : period === "year" ? 367 : null);
  const returnsInPeriod =
    period === "month"
      ? returns.filter((r) => monthKey(r.date, timeZone) === monthKey(now, timeZone))
      : period === "year"
        ? returns.filter((r) => dayKey(r.date, timeZone).slice(0, 4) === dayKey(now, timeZone).slice(0, 4))
        : returns;
  const ranked = rankCustomers(inPeriod, 10, returnsInPeriod);
  const customers = await db.customer.findMany({
    where: { id: { in: ranked.map((r) => r.customerId) } },
    select: { id: true, name: true, phone: true },
  });
  const byId = new Map(customers.map((c) => [c.id, c]));
  return ranked.map((r) => ({ ...r, customer: byId.get(r.customerId)! }));
}

/** Small per-permission numbers for the home page. */
export async function getHomeStats(options: { sales: boolean; inventory: boolean; purchases: boolean }) {
  const timeZone = businessTimeZone();
  const now = new Date();
  const [todaySales, lowStock, openOrders] = await Promise.all([
    options.sales
      ? Promise.all([invoicesSince(1), returnsSince(1)]).then(([rows, rets]) => summarizeSales(rows, now, timeZone, rets).today)
      : null,
    options.inventory ? countLowStock() : null,
    options.purchases ? db.purchaseOrder.count({ where: { status: "OPEN" } }) : null,
  ]);
  return { todaySales, lowStock, openOrders };
}
