import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AccessDenied } from "@/components/layout/access-denied";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { fromCents, toCents } from "@/lib/money";
import { getInvoice } from "@/lib/sales/queries";
import { ReturnForm } from "./return-form";

export const metadata: Metadata = { title: "مرتجع بيع | نظام ERP" };

export default async function NewReturnPage({ params }: PageProps<"/sales/[id]/return">) {
  const user = await requireUser();
  if (!can(user, "sales.return")) return <AccessDenied />;

  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const invoice = await getInvoice(id);
  if (!invoice) notFound();

  const refundedCents = invoice.returns.reduce((sum, r) => sum + toCents(r.total), 0);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <Link href={`/sales/${invoice.id}`} className="text-sm text-muted-foreground hover:underline">
          ← الفاتورة <bdi>{invoice.number}</bdi>
        </Link>
        <h1 className="mt-1 text-2xl font-bold">مرتجع بيع</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            من الفاتورة <bdi className="font-mono">{invoice.number}</bdi> — {invoice.customer.name}
          </CardTitle>
          <CardDescription>أدخل الكمية المرتجعة لكل صنف. لا يمكن إرجاع أكثر مما بيع.</CardDescription>
        </CardHeader>
        <CardContent>
          {invoice.returnableQty === 0 ? (
            <p className="py-6 text-center text-muted-foreground">أُرجعت كل أصناف هذه الفاتورة بالفعل.</p>
          ) : (
            <ReturnForm
              invoiceId={invoice.id}
              subtotal={invoice.subtotal.toFixed(2)}
              total={invoice.total.toFixed(2)}
              previouslyRefunded={fromCents(refundedCents)}
              lines={invoice.items.map((i) => ({
                id: i.id,
                name: i.product.name,
                sku: i.product.sku,
                qty: i.qty,
                returnedQty: i.returnedQty,
                unitPrice: i.unitPrice.toFixed(2),
              }))}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
