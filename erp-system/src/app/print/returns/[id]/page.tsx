import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AccessDenied } from "@/components/layout/access-denied";
import { PrintDocument, PrintLines, PrintTotals } from "@/components/print/print-document";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { formatCurrency, formatDateTime, formatMoney, formatQty } from "@/lib/inventory/format";
import { getReturn } from "@/lib/sales/queries";

export const metadata: Metadata = { title: "طباعة مرتجع | نظام ERP" };

export default async function PrintReturnPage({ params }: PageProps<"/print/returns/[id]">) {
  const user = await requireUser();
  if (!can(user, "sales.read")) return <AccessDenied />;

  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const ret = await getReturn(id);
  if (!ret) notFound();

  return (
    <PrintDocument
      title="مرتجع بيع"
      number={ret.number}
      backHref={`/sales/returns/${ret.id}`}
      meta={[
        { label: "العميل", value: ret.invoice.customer.name },
        { label: "التاريخ", value: formatDateTime(ret.date) },
        { label: "الفاتورة الأصلية", value: ret.invoice.number, ltr: true },
        { label: "السبب", value: ret.reason },
      ]}
    >
      <PrintLines
        headers={["#", "الصنف", "الكود", "الكمية", "سعر الوحدة", "المسترد"]}
        rows={ret.items.map((item, i) => [
          i + 1,
          item.product.name,
          item.product.sku,
          formatQty(item.qty),
          formatMoney(item.unitPrice),
          formatMoney(item.lineTotal),
        ])}
      />
      <PrintTotals rows={[{ label: "إجمالي المسترد", value: formatCurrency(ret.total), strong: true }]} />
    </PrintDocument>
  );
}
