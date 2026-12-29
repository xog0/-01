import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, Pencil } from "lucide-react";

import { AccessDenied } from "@/components/layout/access-denied";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { formatCurrency, formatDateTime, formatQty } from "@/lib/inventory/format";
import { getProduct, listMovements } from "@/lib/inventory/queries";
import { isLowStock } from "@/lib/inventory/stock";
import { cn } from "@/lib/utils";
import { AdjustStockForm } from "./adjust-stock-form";

export const metadata: Metadata = { title: "صنف | نظام ERP" };

const MOVEMENT_LABELS = { IN: "وارد", OUT: "صادر", ADJUST: "تعديل" } as const;

export default async function ProductPage({ params }: PageProps<"/inventory/[id]">) {
  const user = await requireUser();
  if (!can(user, "inventory.read")) return <AccessDenied />;

  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [product, movements] = await Promise.all([getProduct(id), listMovements(id)]);
  if (!product) notFound();

  const low = product.isActive && isLowStock(product.stock, product.reorderLevel);
  const showCost = can(user, "inventory.update") || can(user, "reports.read");
  // Movements created by a document link back to it, if the user may see it.
  const refLink = (refType: string | null, refId: number | null) => {
    if (!refId) return null;
    if (refType === "sales_invoice" && can(user, "sales.read")) return `/sales/${refId}`;
    if (refType === "sales_return" && can(user, "sales.read")) return `/sales/returns/${refId}`;
    if (refType === "purchase_order" && can(user, "purchases.read")) return `/purchases/${refId}`;
    return null;
  };

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/inventory" className="text-sm text-muted-foreground hover:underline">
            ← المخزون
          </Link>
          <h1 className="mt-1 text-2xl font-bold">
            {product.name}
            {!product.isActive && <Badge variant="secondary" className="ms-2 align-middle">موقوف</Badge>}
          </h1>
          <p className="font-mono text-sm text-muted-foreground" dir="ltr">
            {product.sku}
          </p>
        </div>
        {can(user, "inventory.update") && (
          <Button asChild variant="outline">
            <Link href={`/inventory/${product.id}/edit`}>
              <Pencil aria-hidden />
              تعديل البيانات
            </Link>
          </Button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="الرصيد الحالي" value={formatQty(product.stock)} danger={low} />
        <Stat label="حد الطلب" value={formatQty(product.reorderLevel)} />
        <Stat label="سعر البيع" value={formatCurrency(product.sellPrice)} />
        {showCost && <Stat label="سعر التكلفة" value={formatCurrency(product.costPrice)} />}
      </div>

      {low && (
        <p className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-4 py-2 text-sm text-destructive">
          <AlertTriangle className="size-4" aria-hidden />
          الرصيد وصل إلى حد الطلب أو أقل. يُنصح بطلب كمية جديدة.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {can(user, "inventory.adjust") && (
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle>تعديل الرصيد يدوياً</CardTitle>
              <CardDescription>أدخل الكمية الموجودة فعلاً، والفرق يُسجَّل كحركة.</CardDescription>
            </CardHeader>
            <CardContent>
              <AdjustStockForm productId={product.id} currentStock={product.stock} />
            </CardContent>
          </Card>
        )}

        <Card className={can(user, "inventory.adjust") ? "lg:col-span-2" : "lg:col-span-3"}>
          <CardHeader>
            <CardTitle>حركة المخزون</CardTitle>
            <CardDescription>آخر {movements.length} حركة</CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            {movements.length === 0 ? (
              <p className="py-6 text-center text-muted-foreground">لا توجد حركات بعد.</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="text-muted-foreground">
                  <tr className="border-b">
                    <th className="py-2 text-start font-medium">التاريخ</th>
                    <th className="py-2 text-start font-medium">النوع</th>
                    <th className="py-2 text-start font-medium">الكمية</th>
                    <th className="py-2 text-start font-medium">الرصيد بعدها</th>
                    <th className="py-2 text-start font-medium">ملاحظة</th>
                    <th className="py-2 text-start font-medium">بواسطة</th>
                  </tr>
                </thead>
                <tbody>
                  {movements.map((m) => (
                    <tr key={m.id} className="border-b last:border-0">
                      <td className="py-2 whitespace-nowrap">{formatDateTime(m.createdAt)}</td>
                      <td className="py-2">
                        <Badge variant="outline">{MOVEMENT_LABELS[m.type]}</Badge>
                      </td>
                      <td className={cn("py-2 font-semibold", m.qty > 0 ? "text-success" : "text-destructive")}>
                        {/* bdi keeps the sign before the number inside RTL text */}
                        <bdi dir="ltr">{m.qty > 0 ? `+${m.qty}` : m.qty}</bdi>
                      </td>
                      <td className="py-2">{formatQty(m.balanceAfter)}</td>
                      <td className="py-2">
                        {refLink(m.refType, m.refId) ? (
                          <Link href={refLink(m.refType, m.refId)!} className="underline-offset-2 hover:underline">
                            {m.note}
                          </Link>
                        ) : (
                          (m.note ?? "—")
                        )}
                      </td>
                      <td className="py-2 text-muted-foreground">{m.user?.name ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Stat({ label, value, danger }: { label: string; value: string; danger?: boolean }) {
  return (
    <Card className="gap-1 py-4">
      <CardContent>
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className={cn("text-2xl font-bold", danger && "text-destructive")}>{value}</p>
      </CardContent>
    </Card>
  );
}
