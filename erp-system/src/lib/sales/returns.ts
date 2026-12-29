/**
 * Posting a sales return. No "server-only" import so the seed and
 * integration tests can use it; the database client is passed in.
 */
import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import { fromCents, toCents } from "@/lib/money";
import { calculateRefund, mergeReturnLines } from "@/lib/sales/returns-calc";

/** A business rule was broken; `message` is safe to show to the user. */
export class ReturnError extends Error {}

export const returnNumber = (id: number) => `RET-${String(id).padStart(6, "0")}`;

export type PostReturnInput = {
  invoiceId: number;
  items: { salesItemId: number; qty: number }[];
  reason: string;
  /** true: back to sellable stock; false: written off (no stock change). */
  restock: boolean;
  userId?: string | null;
  /** Only for seeding history; the app always uses the current time. */
  date?: Date;
};

/** Already-returned quantity per invoice line. */
async function returnedByLine(tx: Prisma.TransactionClient, invoiceId: number) {
  const rows = await tx.salesReturnItem.groupBy({
    by: ["salesItemId"],
    where: { salesReturn: { invoiceId } },
    _sum: { qty: true },
  });
  return new Map(rows.map((r) => [r.salesItemId, r._sum.qty ?? 0]));
}

/**
 * One transaction: validates quantities against what is still returnable,
 * creates the return, and (if restocking) adds stock with an IN movement
 * per line. Any failure rolls back everything.
 */
export async function postSalesReturn(db: PrismaClient, input: PostReturnInput) {
  const requested = mergeReturnLines(input.items).filter((l) => l.qty > 0);
  if (requested.length === 0) throw new ReturnError("حدد كمية مرتجعة لصنف واحد على الأقل");
  const date = input.date ?? new Date();

  return db.$transaction(async (tx) => {
    const invoice = await tx.salesInvoice.findUnique({
      where: { id: input.invoiceId },
      include: { items: true },
    });
    if (!invoice) throw new ReturnError("الفاتورة غير موجودة");

    const already = await returnedByLine(tx, invoice.id);
    const lineById = new Map(invoice.items.map((i) => [i.id, i]));

    for (const r of requested) {
      const line = lineById.get(r.salesItemId);
      if (!line) throw new ReturnError("أحد البنود لا يتبع هذه الفاتورة");
      const remaining = line.qty - (already.get(line.id) ?? 0);
      if (r.qty > remaining) {
        throw new ReturnError(`الكمية المرتجعة أكبر من المتاح للإرجاع (المتاح ${remaining})`);
      }
    }

    // Does this return complete the invoice (everything sold has now come back)?
    const completesInvoice = invoice.items.every((line) => {
      const now = requested.find((r) => r.salesItemId === line.id)?.qty ?? 0;
      return (already.get(line.id) ?? 0) + now === line.qty;
    });
    // Added up in exact cents here, not with SQL SUM (floating point in SQLite).
    const previousReturns = await tx.salesReturn.findMany({ where: { invoiceId: invoice.id }, select: { total: true } });
    const previouslyRefundedCents = previousReturns.reduce((sum, r) => sum + toCents(r.total), 0);

    const refund = calculateRefund(
      requested.map((r) => ({
        salesItemId: r.salesItemId,
        qty: r.qty,
        unitPriceCents: toCents(lineById.get(r.salesItemId)!.unitPrice),
      })),
      { subtotalCents: toCents(invoice.subtotal), totalCents: toCents(invoice.total) },
      { completesInvoice, previouslyRefundedCents },
    );

    const created = await tx.salesReturn.create({
      data: {
        number: `TMP-${crypto.randomUUID()}`,
        invoiceId: invoice.id,
        userId: input.userId ?? null,
        date,
        reason: input.reason,
        restocked: input.restock,
        total: new Prisma.Decimal(fromCents(refund.totalCents)),
        items: {
          create: refund.lines.map((l) => {
            const line = lineById.get(l.salesItemId)!;
            return {
              salesItemId: l.salesItemId,
              productId: line.productId,
              qty: l.qty,
              unitPrice: line.unitPrice,
              lineTotal: new Prisma.Decimal(fromCents(l.refundCents)),
            };
          }),
        },
      },
    });
    const salesReturn = await tx.salesReturn.update({
      where: { id: created.id },
      data: { number: returnNumber(created.id) },
    });

    if (input.restock) {
      for (const l of refund.lines) {
        const productId = lineById.get(l.salesItemId)!.productId;
        const product = await tx.product.update({
          where: { id: productId },
          data: { stock: { increment: l.qty } },
          select: { stock: true },
        });
        await tx.stockMovement.create({
          data: {
            productId,
            type: "IN",
            qty: l.qty,
            balanceAfter: product.stock,
            refType: "sales_return",
            refId: salesReturn.id,
            note: `مرتجع بيع ${salesReturn.number}`,
            userId: input.userId ?? null,
            createdAt: date,
          },
        });
      }
    }

    return salesReturn;
  });
}
