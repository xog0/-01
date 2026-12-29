import "server-only";

import { db } from "@/lib/db";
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

export async function getSalesDashboard() {
  const timeZone = businessTimeZone();
  const now = new Date();
  const summary = summarizeSales(await invoicesSince(400), now, timeZone);

  const [topRows, lowStockCount] = await Promise.all([
    db.salesItem.groupBy({
      by: ["productId"],
      where: { invoiceId: { in: summary.thisMonthIds } },
      _sum: { qty: true, lineTotal: true },
      orderBy: { _sum: { qty: "desc" } },
      take: 5,
    }),
    countLowStock(),
  ]);
  const products = await db.product.findMany({
    where: { id: { in: topRows.map((r) => r.productId) } },
    select: { id: true, name: true, sku: true },
  });
  const byId = new Map(products.map((p) => [p.id, p]));
  const topProducts = topRows.map((r) => ({
    product: byId.get(r.productId)!,
    qty: r._sum.qty ?? 0,
    revenue: r._sum.lineTotal?.toFixed(2) ?? "0.00",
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

  const ranked = rankCustomers(inPeriod, 10);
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
      ? invoicesSince(1).then((rows) => summarizeSales(rows, now, timeZone).today)
      : null,
    options.inventory ? countLowStock() : null,
    options.purchases ? db.purchaseOrder.count({ where: { status: "OPEN" } }) : null,
  ]);
  return { todaySales, lowStock, openOrders };
}
