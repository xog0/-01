import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Printer, Undo2 } from "lucide-react";

import { AccessDenied } from "@/components/layout/access-denied";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { formatCurrency, formatDateTime, formatMoney, formatQty } from "@/lib/inventory/format";
import { fromCents, toCents } from "@/lib/money";
import { getInvoice } from "@/lib/sales/queries";

export const metadata: Metadata = { title: "فاتورة بيع | نظام ERP" };

export default async function InvoicePage({ params }: PageProps<"/sales/[id]">) {
  const user = await requireUser();
  if (!can(user, "sales.read")) return <AccessDenied />;

  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const invoice = await getInvoice(id);
  if (!invoice) notFound();

  const canSeeProducts = can(user, "inventory.read");
  const refundedCents = invoice.returns.reduce((sum, r) => sum + toCents(r.total), 0);
  const fullyReturned = invoice.returnableQty === 0;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/sales" className="text-sm text-muted-foreground hover:underline">
            ← فواتير البيع
          </Link>
          <h1 className="mt-1 flex items-center gap-3 text-2xl font-bold">
            فاتورة <bdi className="font-mono">{invoice.number}</bdi>
            <Badge className="bg-success text-white">مُرحّلة</Badge>
            {invoice.returns.length > 0 && (
              <Badge variant="secondary">{fullyReturned ? "مرتجعة بالكامل" : "مرتجع جزئي"}</Badge>
            )}
          </h1>
        </div>
        <div className="flex gap-2">
          {can(user, "sales.return") && !fullyReturned && (
            <Button asChild variant="outline">
              <Link href={`/sales/${invoice.id}/return`}>
                <Undo2 aria-hidden />
                مرتجع
              </Link>
            </Button>
          )}
          <Button asChild variant="outline">
            <a href={`/print/sales/${invoice.id}`} target="_blank" rel="noopener">
              <Printer aria-hidden />
              طباعة / PDF
            </a>
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="grid gap-4 text-sm sm:grid-cols-3">
          <Info label="العميل" value={invoice.customer.name} sub={invoice.customer.phone ?? undefined} />
          <Info label="التاريخ" value={formatDateTime(invoice.date)} />
          <Info label="بواسطة" value={invoice.user?.name ?? "—"} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>البنود</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-muted-foreground">
              <tr className="border-b">
                <th className="py-2 text-start font-medium">الصنف</th>
                <th className="py-2 text-start font-medium">الكمية</th>
                {invoice.returns.length > 0 && <th className="py-2 text-start font-medium">المرتجع</th>}
                <th className="py-2 text-start font-medium">سعر الوحدة</th>
                <th className="py-2 text-start font-medium">الإجمالي</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item) => (
                <tr key={item.id} className="border-b last:border-0">
                  <td className="py-3">
                    {canSeeProducts ? (
                      <Link href={`/inventory/${item.product.id}`} className="hover:underline">
                        {item.product.name}
                      </Link>
                    ) : (
                      item.product.name
                    )}
                    <span className="ms-2 font-mono text-xs text-muted-foreground">
                      <bdi>{item.product.sku}</bdi>
                    </span>
                  </td>
                  <td className="py-3">{formatQty(item.qty)}</td>
                  {invoice.returns.length > 0 && (
                    <td className="py-3 text-muted-foreground">{item.returnedQty ? formatQty(item.returnedQty) : "—"}</td>
                  )}
                  <td className="py-3">{formatMoney(item.unitPrice)}</td>
                  <td className="py-3 font-medium">{formatMoney(item.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <dl className="ms-auto mt-6 flex max-w-xs flex-col gap-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">المجموع</dt>
              <dd>{formatMoney(invoice.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">الخصم</dt>
              <dd>{formatMoney(invoice.discount)}</dd>
            </div>
            <div className="flex justify-between border-t pt-2 text-base font-bold">
              <dt>الإجمالي</dt>
              <dd>{formatCurrency(invoice.total)}</dd>
            </div>
            {refundedCents > 0 && (
              <>
                <div className="flex justify-between text-destructive">
                  <dt>المرتجعات</dt>
                  <dd>−{formatMoney(fromCents(refundedCents))}</dd>
                </div>
                <div className="flex justify-between border-t pt-2 font-semibold">
                  <dt>الصافي بعد المرتجعات</dt>
                  <dd>{formatCurrency(fromCents(toCents(invoice.total) - refundedCents))}</dd>
                </div>
              </>
            )}
          </dl>

          {invoice.note && <p className="mt-4 text-sm text-muted-foreground">ملاحظة: {invoice.note}</p>}
        </CardContent>
      </Card>

      {invoice.returns.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>مرتجعات هذه الفاتورة</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y text-sm">
              {invoice.returns.map((r) => (
                <li key={r.id} className="flex items-center justify-between py-2">
                  <Link href={`/sales/returns/${r.id}`} className="font-mono hover:underline">
                    <bdi>{r.number}</bdi>
                  </Link>
                  <span className="text-muted-foreground">{formatDateTime(r.date)}</span>
                  <span className="font-medium tabular-nums">{formatMoney(r.total)}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Info({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div>
      <p className="text-muted-foreground">{label}</p>
      <p className="font-medium">{value}</p>
      {sub && (
        <p className="text-muted-foreground" dir="ltr">
          <span className="block text-end">{sub}</span>
        </p>
      )}
    </div>
  );
}
