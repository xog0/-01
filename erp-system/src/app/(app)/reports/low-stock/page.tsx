import type { Metadata } from "next";
import Link from "next/link";

import { AccessDenied } from "@/components/layout/access-denied";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { formatMoney, formatQty } from "@/lib/inventory/format";
import { fromCents, toCents } from "@/lib/money";
import { getLowStockReport } from "@/lib/reports/queries";

export const metadata: Metadata = { title: "تقرير النواقص | نظام ERP" };

export default async function LowStockReportPage() {
  const user = await requireUser();
  if (!can(user, "inventory.read")) return <AccessDenied />;

  const rows = await getLowStockReport();
  const showCost = can(user, "inventory.update") || can(user, "reports.read");
  const estimateCents = rows.reduce((sum, r) => sum + toCents(r.costPrice) * r.suggested, 0);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">تقرير النواقص</h1>
          <p className="text-sm text-muted-foreground">الأصناف النشطة التي وصل رصيدها إلى حد الطلب أو أقل</p>
        </div>
        {can(user, "purchases.create") && rows.length > 0 && (
          <Button asChild>
            <Link href="/purchases/new">أمر شراء جديد</Link>
          </Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{formatQty(rows.length)} صنف</CardTitle>
          <CardDescription>
            الكمية المقترحة = (حد الطلب × 2) − الرصيد − الكمية في أوامر شراء مفتوحة
            {showCost && rows.length > 0 && <> · التكلفة التقديرية للطلب المقترح: {formatMoney(fromCents(estimateCents))}</>}
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {rows.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">لا توجد نواقص. كل الأصناف فوق حد الطلب.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-muted-foreground">
                <tr className="border-b">
                  <th className="py-2 text-start font-medium">الصنف</th>
                  <th className="py-2 text-start font-medium">التصنيف</th>
                  <th className="py-2 text-start font-medium">الرصيد</th>
                  <th className="py-2 text-start font-medium">حد الطلب</th>
                  <th className="py-2 text-start font-medium">في الطريق</th>
                  <th className="py-2 text-start font-medium">الكمية المقترحة</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b last:border-0">
                    <td className="py-3">
                      <Link href={`/inventory/${r.id}`} className="font-medium hover:underline">
                        {r.name}
                      </Link>
                      <span className="ms-2 font-mono text-xs text-muted-foreground">
                        <bdi>{r.sku}</bdi>
                      </span>
                    </td>
                    <td className="py-3">{r.category.name}</td>
                    <td className="py-3 font-semibold tabular-nums text-destructive">
                      {formatQty(r.stock)}
                      {r.stock === 0 && <Badge variant="destructive" className="ms-2">نفد</Badge>}
                    </td>
                    <td className="py-3 tabular-nums">{formatQty(r.reorderLevel)}</td>
                    <td className="py-3 tabular-nums">{r.onOrder > 0 ? formatQty(r.onOrder) : "—"}</td>
                    <td className="py-3 font-semibold tabular-nums">{r.suggested > 0 ? formatQty(r.suggested) : "مغطّى"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
