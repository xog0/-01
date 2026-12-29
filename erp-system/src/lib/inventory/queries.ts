import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";

export type ProductFilters = { q?: string; category?: number; low?: "1" };

export async function listProducts(filters: ProductFilters) {
  const where: Prisma.ProductWhereInput = {
    ...(filters.category && { categoryId: filters.category }),
    ...(filters.q && {
      OR: [{ name: { contains: filters.q } }, { sku: { contains: filters.q.toUpperCase() } }],
    }),
  };

  const products = await db.product.findMany({
    where,
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
    include: { category: { select: { name: true } } },
  });

  // "Low stock" compares two columns, so it is filtered here.
  return filters.low
    ? products.filter((p) => p.isActive && p.reorderLevel > 0 && p.stock <= p.reorderLevel)
    : products;
}

export function getProduct(id: number) {
  return db.product.findUnique({
    where: { id },
    include: { category: { select: { id: true, name: true } } },
  });
}

export function listMovements(productId: number, take = 50) {
  return db.stockMovement.findMany({
    where: { productId },
    orderBy: { id: "desc" },
    take,
    include: { user: { select: { name: true } } },
  });
}

export function listCategories() {
  return db.category.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { products: true } } },
  });
}
