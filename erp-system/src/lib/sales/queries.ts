import "server-only";

import { db } from "@/lib/db";

export function listInvoices(q?: string) {
  return db.salesInvoice.findMany({
    where: q
      ? { OR: [{ number: { contains: q.toUpperCase() } }, { customer: { name: { contains: q } } }] }
      : undefined,
    orderBy: { id: "desc" },
    take: 200,
    include: {
      customer: { select: { name: true } },
      user: { select: { name: true } },
      _count: { select: { items: true } },
    },
  });
}

export async function getInvoice(id: number) {
  const invoice = await db.salesInvoice.findUnique({
    where: { id },
    include: {
      customer: true,
      user: { select: { name: true } },
      items: { orderBy: { id: "asc" }, include: { product: { select: { id: true, sku: true, name: true } } } },
      returns: { orderBy: { id: "asc" }, select: { id: true, number: true, date: true, total: true, restocked: true } },
    },
  });
  if (!invoice) return null;

  // How much of each line has already come back.
  const returned = await db.salesReturnItem.groupBy({
    by: ["salesItemId"],
    where: { salesReturn: { invoiceId: id } },
    _sum: { qty: true },
  });
  const returnedByLine = new Map(returned.map((r) => [r.salesItemId, r._sum.qty ?? 0]));
  const items = invoice.items.map((item) => ({ ...item, returnedQty: returnedByLine.get(item.id) ?? 0 }));
  const returnableQty = items.reduce((sum, i) => sum + i.qty - i.returnedQty, 0);
  return { ...invoice, items, returnableQty };
}

export function listReturns(q?: string) {
  return db.salesReturn.findMany({
    where: q
      ? {
          OR: [
            { number: { contains: q.toUpperCase() } },
            { invoice: { number: { contains: q.toUpperCase() } } },
            { invoice: { customer: { name: { contains: q } } } },
          ],
        }
      : undefined,
    orderBy: { id: "desc" },
    take: 200,
    include: {
      invoice: { select: { id: true, number: true, customer: { select: { name: true } } } },
      user: { select: { name: true } },
      _count: { select: { items: true } },
    },
  });
}

export function getReturn(id: number) {
  return db.salesReturn.findUnique({
    where: { id },
    include: {
      invoice: { select: { id: true, number: true, date: true, customer: { select: { name: true, phone: true } } } },
      user: { select: { name: true } },
      items: { orderBy: { id: "asc" }, include: { product: { select: { id: true, sku: true, name: true } } } },
    },
  });
}

/** Active products, for the invoice form. */
export async function listSellableProducts() {
  const products = await db.product.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, sku: true, name: true, sellPrice: true, stock: true },
  });
  return products.map((p) => ({ ...p, sellPrice: p.sellPrice.toFixed(2) }));
}

export function listCustomers() {
  return db.customer.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { invoices: true } } },
  });
}

export function getCustomer(id: number) {
  return db.customer.findUnique({
    where: { id },
    include: { _count: { select: { invoices: true } } },
  });
}
