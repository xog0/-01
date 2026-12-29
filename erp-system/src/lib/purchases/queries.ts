import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";

export function listPurchaseOrders(filters: { q?: string; status?: "OPEN" | "RECEIVED" | "CANCELLED" }) {
  const where: Prisma.PurchaseOrderWhereInput = {
    ...(filters.status && { status: filters.status }),
    ...(filters.q && {
      OR: [{ number: { contains: filters.q.toUpperCase() } }, { supplier: { name: { contains: filters.q } } }],
    }),
  };
  return db.purchaseOrder.findMany({
    where,
    orderBy: { id: "desc" },
    take: 200,
    include: {
      supplier: { select: { name: true } },
      user: { select: { name: true } },
      _count: { select: { items: true } },
    },
  });
}

export function getPurchaseOrder(id: number) {
  return db.purchaseOrder.findUnique({
    where: { id },
    include: {
      supplier: true,
      user: { select: { name: true } },
      receivedBy: { select: { name: true } },
      items: {
        orderBy: { id: "asc" },
        include: { product: { select: { id: true, sku: true, name: true, stock: true, costPrice: true } } },
      },
    },
  });
}

/** Active products with their current cost, for the order form. */
export async function listOrderableProducts() {
  const products = await db.product.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, sku: true, name: true, costPrice: true, stock: true },
  });
  return products.map((p) => ({ ...p, costPrice: p.costPrice.toFixed(2) }));
}

export function listSuppliers() {
  return db.supplier.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { orders: true } } },
  });
}

export function getSupplier(id: number) {
  return db.supplier.findUnique({
    where: { id },
    include: { _count: { select: { orders: true } } },
  });
}
