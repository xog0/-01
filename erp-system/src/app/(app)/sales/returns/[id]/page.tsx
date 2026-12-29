import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Printer } from "lucide-react";

import { AccessDenied } from "@/components/layout/access-denied";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { formatCurrency, formatDateTime, formatMoney, formatQty } from "@/lib/inventory/format";
import { getReturn } from "@/lib/sales/queries";

export const metadata: Metadata = { title: "مرتجع بيع | نظام ERP" };

export default async function ReturnPage({ params, searchParams }: PageProps<"/sales/returns/[id]">) {
  const user = await requireUser();
  if (!can(user, "sales.read")) return <AccessDenied />;

  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const ret = await getReturn(id);
  if (!ret) notFound();
  const justCreated = (await searchParams).done === "created";

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/sales/returns" className="text-sm text-muted-foreground hover:underline">
            ← المرتجعات
          </Link>
          <h1 className="mt-1 flex items-center gap-3 text-2xl font-bold">
            مرتجع <bdi className="font-mono">{ret.number}</bdi>
            {ret.restocked ? <Badge variant="outline">أُعيد للمخزون</Badge> : <Badge variant="secondary">تالف — لم يُعد للمخزون</Badge>}
          </h1>
        </div>
        <Button asChild variant="outline">
          <a href={`/print/returns/${ret.id}`} target="_blank" rel="noopener">
            <Printer aria-hidden />
            طباعة / PDF
          </a>
        </Button>
      </div>

      {justCreated && (
        <p role="status" className="flex items-center gap-2 rounded-md border border-success/30 bg-success/5 px-4 py-2 text-sm text-success">
          <CheckCircle2 className="size-4" aria-hidden />
          تم تسجيل المرتجع{ret.restocked ? " وإعادة الكميات للمخزون" : ""}.
        </p>
      )}

      <Card>
        <CardContent className="grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <p className="text-muted-foreground">الفاتورة الأصلية</p>
            <Link href={`/sales/${ret.invoice.id}`} className="font-medium hover:underline">
              <bdi className="font-mono">{ret.invoice.number}</bdi>
            </Link>
            <p className="text-muted-foreground">{ret.invoice.customer.name}</p>
          </div>
          <div>
            <p className="text-muted-foreground">تاريخ المرتجع</p>
            <p className="font-medium">{formatDateTime(ret.date)}</p>
            <p className="text-muted-foreground">{ret.user?.name ?? "—"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">السبب</p>
            <p className="font-medium">{ret.reason}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>الأصناف المرتجعة</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-muted-foreground">
              <tr className="border-b">
                <th className="py-2 text-start font-medium">الصنف</th>
                <th className="py-2 text-start font-medium">الكمية</th>
                <th className="py-2 text-start font-medium">سعر الوحدة</th>
                <th className="py-2 text-start font-medium">المسترد</th>
              </tr>
            </thead>
            <tbody>
              {ret.items.map((item) => (
                <tr key={item.id} className="border-b last:border-0">
                  <td className="py-3">
                    {item.product.name}
                    <span className="ms-2 font-mono text-xs text-muted-foreground">
                      <bdi>{item.product.sku}</bdi>
                    </span>
                  </td>
                  <td className="py-3">{formatQty(item.qty)}</td>
                  <td className="py-3">{formatMoney(item.unitPrice)}</td>
                  <td className="py-3 font-medium">{formatMoney(item.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="ms-auto mt-6 flex max-w-xs justify-between border-t pt-2 text-base font-bold">
            <span>إجمالي المسترد</span>
            <span>{formatCurrency(ret.total)}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
