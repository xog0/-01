import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AccessDenied } from "@/components/layout/access-denied";
import { PrintDocument, PrintLines, PrintTotals } from "@/components/print/print-document";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { formatCurrency, formatDateTime, formatMoney, formatQty } from "@/lib/inventory/format";
import { getInvoice } from "@/lib/sales/queries";

export const metadata: Metadata = { title: "طباعة فاتورة | نظام ERP" };

export default async function PrintInvoicePage({ params }: PageProps<"/print/sales/[id]">) {
  const user = await requireUser();
  if (!can(user, "sales.read")) return <AccessDenied />;

  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const invoice = await getInvoice(id);
  if (!invoice) notFound();

  return (
    <PrintDocument
      title="فاتورة بيع"
      number={invoice.number}
      backHref={`/sales/${invoice.id}`}
      footer="شكراً لتعاملكم معنا"
      meta={[
        { label: "العميل", value: invoice.customer.name },
        { label: "التاريخ", value: formatDateTime(invoice.date) },
        ...(invoice.customer.phone ? [{ label: "هاتف العميل", value: invoice.customer.phone, ltr: true }] : []),
        { label: "البائع", value: invoice.user?.name ?? "—" },
      ]}
    >
      <PrintLines
        headers={["#", "الصنف", "الكود", "الكمية", "سعر الوحدة", "الإجمالي"]}
        rows={invoice.items.map((item, i) => [
          i + 1,
          item.product.name,
          item.product.sku,
          formatQty(item.qty),
          formatMoney(item.unitPrice),
          formatMoney(item.lineTotal),
        ])}
      />
      <PrintTotals
        rows={[
          { label: "المجموع", value: formatMoney(invoice.subtotal) },
          ...(invoice.discount.isZero() ? [] : [{ label: "الخصم", value: formatMoney(invoice.discount) }]),
          { label: "الإجمالي", value: formatCurrency(invoice.total), strong: true },
        ]}
      />
      {invoice.note && <p className="mt-6 text-neutral-600">ملاحظة: {invoice.note}</p>}
    </PrintDocument>
  );
}
