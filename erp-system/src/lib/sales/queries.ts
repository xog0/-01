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

export function getInvoice(id: number) {
  return db.salesInvoice.findUnique({
    where: { id },
    include: {
      customer: true,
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
