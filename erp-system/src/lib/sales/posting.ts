/**
 * Posting a sales invoice: the heart of the ERP.
 * No "server-only" import so the seed and integration tests can use it;
 * the database client is passed in.
 */
import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import { fromCents } from "@/lib/money";
import { calculateInvoice, mergeLines, type InvoiceLineInput } from "@/lib/sales/calc";

export type PostInvoiceInput = {
  customerId: number;
  items: InvoiceLineInput[];
  discountCents: number;
  note?: string;
  userId?: string | null;
  /** Only for seeding history; the app always uses the current time. */
  date?: Date;
};

/** A business rule was broken; `message` is safe to show to the user. */
export class SalesError extends Error {}

export const invoiceNumber = (id: number) => `INV-${String(id).padStart(6, "0")}`;

/**
 * Creates the invoice and its items, deducts stock and records an OUT
 * movement per item, all in one transaction. Any failure rolls back everything.
 */
export function postSalesInvoice(db: PrismaClient, input: PostInvoiceInput) {
  const lines = mergeLines(input.items);
  const date = input.date ?? new Date();

  return db.$transaction(async (tx) => {
    const customer = await tx.customer.findUnique({ where: { id: input.customerId }, select: { id: true } });
    if (!customer) throw new SalesError("العميل غير موجود");

    const products = await tx.product.findMany({
      where: { id: { in: lines.map((l) => l.productId) } },
      select: { id: true, name: true, stock: true, sellPrice: true, isActive: true },
    });
    const byId = new Map(products.map((p) => [p.id, p]));

    for (const line of lines) {
      const product = byId.get(line.productId);
      if (!product || !product.isActive) throw new SalesError("أحد الأصناف غير موجود أو موقوف");
      if (product.stock < line.qty) {
        throw new SalesError(`الرصيد غير كافٍ لـ "${product.name}": المتاح ${product.stock} والمطلوب ${line.qty}`);
      }
    }

    // Prices always come from the product, never from the browser.
    const totals = calculateInvoice(
      lines,
      new Map(products.map((p) => [p.id, p.sellPrice])),
      input.discountCents,
    );
    if (totals.discountTooLarge) throw new SalesError("الخصم أكبر من إجمالي الفاتورة");

    const created = await tx.salesInvoice.create({
      data: {
        number: `TMP-${crypto.randomUUID()}`,
        customerId: input.customerId,
        userId: input.userId ?? null,
        date,
        subtotal: new Prisma.Decimal(fromCents(totals.subtotalCents)),
        discount: new Prisma.Decimal(fromCents(totals.discountCents)),
        total: new Prisma.Decimal(fromCents(totals.totalCents)),
        note: input.note,
        items: {
          create: totals.lines.map((l) => ({
            productId: l.productId,
            qty: l.qty,
            unitPrice: new Prisma.Decimal(fromCents(l.unitPriceCents)),
            lineTotal: new Prisma.Decimal(fromCents(l.lineTotalCents)),
          })),
        },
      },
    });
    // The number comes from the id, so it is unique without a race.
    const invoice = await tx.salesInvoice.update({
      where: { id: created.id },
      data: { number: invoiceNumber(created.id) },
    });

    for (const line of totals.lines) {
      // The stock condition guards against a concurrent sale taking the same units.
      const updated = await tx.product
        .update({
          where: { id: line.productId, stock: { gte: line.qty } },
          data: { stock: { decrement: line.qty } },
          select: { stock: true },
        })
        .catch((error: unknown) => {
          if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
            throw new SalesError(`الرصيد تغيّر أثناء الحفظ لـ "${byId.get(line.productId)?.name}"، حاول مرة أخرى`);
          }
          throw error;
        });

      await tx.stockMovement.create({
        data: {
          productId: line.productId,
          type: "OUT",
          qty: -line.qty,
          balanceAfter: updated.stock,
          refType: "sales_invoice",
          refId: invoice.id,
          note: `فاتورة بيع ${invoice.number}`,
          userId: input.userId ?? null,
          createdAt: date,
        },
      });
    }

    return invoice;
  });
}
