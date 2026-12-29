import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AccessDenied } from "@/components/layout/access-denied";
import { PrintDocument, PrintLines, PrintTotals } from "@/components/print/print-document";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { formatCurrency, formatDateTime, formatMoney, formatQty } from "@/lib/inventory/format";
import { getPurchaseOrder } from "@/lib/purchases/queries";

export const metadata: Metadata = { title: "طباعة أمر شراء | نظام ERP" };

const STATUS = { OPEN: "مفتوح", RECEIVED: "مُستلَم", CANCELLED: "ملغي" } as const;

export default async function PrintPurchaseOrderPage({ params }: PageProps<"/print/purchases/[id]">) {
  const user = await requireUser();
  if (!can(user, "purchases.read")) return <AccessDenied />;

  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const order = await getPurchaseOrder(id);
  if (!order) notFound();

  return (
    <PrintDocument
      title="أمر شراء"
      number={order.number}
      backHref={`/purchases/${order.id}`}
      meta={[
        { label: "المورّد", value: order.supplier.name },
        { label: "التاريخ", value: formatDateTime(order.date) },
        ...(order.supplier.phone ? [{ label: "هاتف المورّد", value: order.supplier.phone, ltr: true }] : []),
        { label: "الحالة", value: STATUS[order.status] },
        ...(order.receivedAt ? [{ label: "تاريخ الاستلام", value: formatDateTime(order.receivedAt) }] : []),
      ]}
    >
      <PrintLines
        headers={["#", "الصنف", "الكود", "الكمية", "تكلفة الوحدة", "الإجمالي"]}
        rows={order.items.map((item, i) => [
          i + 1,
          item.product.name,
          item.product.sku,
          formatQty(item.qty),
          formatMoney(item.unitCost),
          formatMoney(item.lineTotal),
        ])}
      />
      <PrintTotals rows={[{ label: "الإجمالي", value: formatCurrency(order.total), strong: true }]} />
      {order.note && <p className="mt-6 text-neutral-600">ملاحظة: {order.note}</p>}
    </PrintDocument>
  );
}
