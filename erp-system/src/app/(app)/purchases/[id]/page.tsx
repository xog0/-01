import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Printer } from "lucide-react";

import { AccessDenied } from "@/components/layout/access-denied";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { formatCurrency, formatDateTime, formatMoney, formatQty } from "@/lib/inventory/format";
import { getPurchaseOrder } from "@/lib/purchases/queries";
import { PurchaseStatusBadge } from "../status-badge";
import { CancelOrderForm, ReceiveOrderForm } from "./order-actions";

export const metadata: Metadata = { title: "أمر شراء | نظام ERP" };

const DONE_MESSAGES: Record<string, string> = {
  received: "تم الاستلام وزيادة المخزون.",
  cancelled: "تم إلغاء أمر الشراء.",
};

export default async function PurchaseOrderPage({ params, searchParams }: PageProps<"/purchases/[id]">) {
  const user = await requireUser();
  if (!can(user, "purchases.read")) return <AccessDenied />;

  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const order = await getPurchaseOrder(id);
  if (!order) notFound();

  const done = (await searchParams).done;
  const doneMessage = typeof done === "string" && Object.hasOwn(DONE_MESSAGES, done) ? DONE_MESSAGES[done] : undefined;
  const isOpen = order.status === "OPEN";
  const canReceive = isOpen && can(user, "purchases.receive");
  const canCancel = isOpen && can(user, "purchases.create");
  const canSeeProducts = can(user, "inventory.read");

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/purchases" className="text-sm text-muted-foreground hover:underline">
            ← أوامر الشراء
          </Link>
          <h1 className="mt-1 flex items-center gap-3 text-2xl font-bold">
            أمر شراء <bdi className="font-mono">{order.number}</bdi>
            <PurchaseStatusBadge status={order.status} />
          </h1>
        </div>
        <Button asChild variant="outline">
          <a href={`/print/purchases/${order.id}`} target="_blank" rel="noopener">
            <Printer aria-hidden />
            طباعة / PDF
          </a>
        </Button>
      </div>

      {doneMessage && (
        <p role="status" className="flex items-center gap-2 rounded-md border border-success/30 bg-success/5 px-4 py-2 text-sm text-success">
          <CheckCircle2 className="size-4" aria-hidden />
          {doneMessage}
        </p>
      )}

      <Card>
        <CardContent className="grid gap-4 text-sm sm:grid-cols-3">
          <Info label="المورّد" value={order.supplier.name} />
          <Info label="تاريخ الأمر" value={formatDateTime(order.date)} sub={order.user?.name} />
          {order.receivedAt && (
            <Info label="تاريخ الاستلام" value={formatDateTime(order.receivedAt)} sub={order.receivedBy?.name} />
          )}
        </CardContent>
      </Card>

      {(canReceive || canCancel) && (
        <Card>
          <CardHeader>
            <CardTitle>الإجراءات</CardTitle>
            <CardDescription>المخزون لا يتغير إلا عند الاستلام.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {canReceive && <ReceiveOrderForm id={order.id} />}
            {canCancel && <CancelOrderForm id={order.id} />}
          </CardContent>
        </Card>
      )}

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
                <th className="py-2 text-start font-medium">تكلفة الوحدة</th>
                <th className="py-2 text-start font-medium">الإجمالي</th>
                {isOpen && <th className="py-2 text-start font-medium">التكلفة الحالية</th>}
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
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
                  <td className="py-3">{formatMoney(item.unitCost)}</td>
                  <td className="py-3 font-medium">{formatMoney(item.lineTotal)}</td>
                  {isOpen && <td className="py-3 text-muted-foreground">{formatMoney(item.product.costPrice)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="ms-auto mt-6 flex max-w-xs justify-between border-t pt-2 text-base font-bold">
            <span>الإجمالي</span>
            <span>{formatCurrency(order.total)}</span>
          </div>
          {order.note && <p className="mt-4 text-sm text-muted-foreground">ملاحظة: {order.note}</p>}
        </CardContent>
      </Card>
    </div>
  );
}

function Info({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div>
      <p className="text-muted-foreground">{label}</p>
      <p className="font-medium">{value}</p>
      {sub && <p className="text-muted-foreground">{sub}</p>}
    </div>
  );
}
