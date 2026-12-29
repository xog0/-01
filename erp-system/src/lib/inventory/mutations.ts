import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { adjustmentDelta } from "@/lib/inventory/stock";

type NewProduct = {
  sku: string;
  name: string;
  categoryId: number;
  costPrice: string;
  sellPrice: string;
  reorderLevel: number;
  initialStock: number;
};

/** Creates a product; an opening balance is recorded as an ADJUST movement. */
export function createProduct(data: NewProduct, userId: string) {
  const { initialStock, ...fields } = data;

  return db.$transaction(async (tx) => {
    const product = await tx.product.create({
      data: {
        ...fields,
        costPrice: new Prisma.Decimal(fields.costPrice),
        sellPrice: new Prisma.Decimal(fields.sellPrice),
        stock: initialStock,
      },
    });
    if (initialStock > 0) {
      await tx.stockMovement.create({
        data: {
          productId: product.id,
          type: "ADJUST",
          qty: initialStock,
          balanceAfter: initialStock,
          note: "رصيد افتتاحي",
          userId,
        },
      });
    }
    return product;
  });
}

/**
 * Sets the stock to a physically counted quantity and records the
 * difference as an ADJUST movement, atomically.
 * Returns the delta (0 means nothing changed and nothing was recorded).
 */
export function adjustStock(productId: number, countedQty: number, reason: string, userId: string) {
  return db.$transaction(async (tx) => {
    const product = await tx.product.findUnique({
      where: { id: productId },
      select: { stock: true },
    });
    if (!product) throw new Error("PRODUCT_NOT_FOUND");

    const delta = adjustmentDelta(product.stock, countedQty);
    if (delta === 0) return 0;

    await tx.product.update({ where: { id: productId }, data: { stock: countedQty } });
    await tx.stockMovement.create({
      data: { productId, type: "ADJUST", qty: delta, balanceAfter: countedQty, note: reason, userId },
    });
    return delta;
  });
}

/** True when the error is a unique-constraint violation (e.g. duplicate SKU). */
export function isUniqueViolation(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}
