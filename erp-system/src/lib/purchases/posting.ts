/**
 * Purchase orders: create (no stock change) → receive (stock goes up).
 * No "server-only" import so the seed and integration tests can use it;
 * the database client is passed in.
 */
import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import { fromCents } from "@/lib/money";
import { calculatePurchase, findDuplicateProduct, type PurchaseLineInput } from "@/lib/purchases/calc";

/** A business rule was broken; `message` is safe to show to the user. */
export class PurchaseError extends Error {}

export const purchaseOrderNumber = (id: number) => `PO-${String(id).padStart(6, "0")}`;

export async function createPurchaseOrder(
  db: PrismaClient,
  input: {
    supplierId: number;
    items: PurchaseLineInput[];
    note?: string;
    userId?: string | null;
    /** Only for seeding history; the app always uses the current time. */
    date?: Date;
  },
) {
  if (findDuplicateProduct(input.items) !== null) {
    throw new PurchaseError("الصنف مكرر في أكثر من بند، اجمعه في بند واحد");
  }

  return db.$transaction(async (tx) => {
    const supplier = await tx.supplier.findUnique({ where: { id: input.supplierId }, select: { id: true } });
    if (!supplier) throw new PurchaseError("المورّد غير موجود");

    const activeCount = await tx.product.count({
      where: { id: { in: input.items.map((l) => l.productId) }, isActive: true },
    });
    if (activeCount !== input.items.length) throw new PurchaseError("أحد الأصناف غير موجود أو موقوف");

    const totals = calculatePurchase(input.items);
    const created = await tx.purchaseOrder.create({
      data: {
        number: `TMP-${crypto.randomUUID()}`,
        supplierId: input.supplierId,
        userId: input.userId ?? null,
        date: input.date ?? new Date(),
        total: new Prisma.Decimal(fromCents(totals.totalCents)),
        note: input.note,
        items: {
          create: totals.lines.map((l) => ({
            productId: l.productId,
            qty: l.qty,
            unitCost: new Prisma.Decimal(fromCents(l.unitCostCents)),
            lineTotal: new Prisma.Decimal(fromCents(l.lineTotalCents)),
          })),
        },
      },
    });
    return tx.purchaseOrder.update({
      where: { id: created.id },
      data: { number: purchaseOrderNumber(created.id) },
    });
  });
}

/**
 * Receives an OPEN order: increases each product's stock, records an IN
 * movement per line and, optionally, sets the product cost price to the
 * purchase cost. One transaction; any failure rolls back everything.
 */
export function receivePurchaseOrder(
  db: PrismaClient,
  input: { id: number; updateCost: boolean; userId?: string | null; /** seeding only */ date?: Date },
) {
  const receivedAt = input.date ?? new Date();
  return db.$transaction(async (tx) => {
    // Flipping the status only when it is still OPEN makes a double receive impossible.
    const claimed = await tx.purchaseOrder.updateMany({
      where: { id: input.id, status: "OPEN" },
      data: { status: "RECEIVED", receivedAt, receivedById: input.userId ?? null },
    });
    if (claimed.count === 0) {
      const exists = await tx.purchaseOrder.findUnique({ where: { id: input.id }, select: { status: true } });
      if (!exists) throw new PurchaseError("أمر الشراء غير موجود");
      throw new PurchaseError(exists.status === "RECEIVED" ? "تم استلام هذا الأمر من قبل" : "هذا الأمر ملغي");
    }

    const order = await tx.purchaseOrder.findUniqueOrThrow({
      where: { id: input.id },
      include: { items: true },
    });

    for (const item of order.items) {
      const product = await tx.product.update({
        where: { id: item.productId },
        data: {
          stock: { increment: item.qty },
          ...(input.updateCost && { costPrice: item.unitCost }),
        },
        select: { stock: true },
      });
      await tx.stockMovement.create({
        data: {
          productId: item.productId,
          type: "IN",
          qty: item.qty,
          balanceAfter: product.stock,
          refType: "purchase_order",
          refId: order.id,
          note: `استلام أمر شراء ${order.number}`,
          userId: input.userId ?? null,
          createdAt: receivedAt,
        },
      });
    }
    return order;
  });
}

/** Cancels an OPEN order. Stock is untouched (it was never received). */
export async function cancelPurchaseOrder(db: PrismaClient, id: number) {
  const result = await db.purchaseOrder.updateMany({
    where: { id, status: "OPEN" },
    data: { status: "CANCELLED" },
  });
  if (result.count === 0) throw new PurchaseError("لا يمكن إلغاء هذا الأمر (غير موجود أو ليس مفتوحاً)");
}
