import type { Metadata } from "next";
import Link from "next/link";

import { AccessDenied } from "@/components/layout/access-denied";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { formatDateTime, formatMoney } from "@/lib/inventory/format";
import { listReturns } from "@/lib/sales/queries";
import { returnFiltersSchema } from "@/lib/sales/schemas";

export const metadata: Metadata = { title: "مرتجعات البيع | نظام ERP" };

export default async function ReturnsPage({ searchParams }: PageProps<"/sales/returns">) {
  const user = await requireUser();
  if (!can(user, "sales.read")) return <AccessDenied />;

  const { q } = returnFiltersSchema.parse(await searchParams);
  const returns = await listReturns(q);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div>
        <Link href="/sales" className="text-sm text-muted-foreground hover:underline">
          ← فواتير البيع
        </Link>
        <h1 className="mt-1 text-2xl font-bold">مرتجعات البيع</h1>
        <p className="text-sm text-muted-foreground">لإنشاء مرتجع: افتح الفاتورة الأصلية واضغط «مرتجع».</p>
      </div>

      <form className="flex gap-3" role="search">
        <Input name="q" defaultValue={q} placeholder="رقم المرتجع أو الفاتورة أو العميل" className="w-72" aria-label="بحث" />
        <Button type="submit" variant="secondary">
          بحث
        </Button>
        {q && (
          <Button asChild variant="ghost">
            <Link href="/sales/returns">مسح</Link>
          </Button>
        )}
      </form>

      <Card>
        <CardContent className="overflow-x-auto">
          {returns.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">لا توجد مرتجعات.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-muted-foreground">
                <tr className="border-b">
                  <th className="py-2 text-start font-medium">رقم المرتجع</th>
                  <th className="py-2 text-start font-medium">التاريخ</th>
                  <th className="py-2 text-start font-medium">الفاتورة</th>
                  <th className="py-2 text-start font-medium">العميل</th>
                  <th className="py-2 text-start font-medium">المسترد</th>
                  <th className="py-2 text-start font-medium">المخزون</th>
                </tr>
              </thead>
              <tbody>
                {returns.map((r) => (
                  <tr key={r.id} className="border-b last:border-0">
                    <td className="py-3 font-mono text-xs">
                      <Link href={`/sales/returns/${r.id}`} className="font-medium hover:underline">
                        <bdi>{r.number}</bdi>
                      </Link>
                    </td>
                    <td className="py-3 whitespace-nowrap">{formatDateTime(r.date)}</td>
                    <td className="py-3 font-mono text-xs">
                      <Link href={`/sales/${r.invoice.id}`} className="hover:underline">
                        <bdi>{r.invoice.number}</bdi>
                      </Link>
                    </td>
                    <td className="py-3">{r.invoice.customer.name}</td>
                    <td className="py-3 font-semibold tabular-nums">{formatMoney(r.total)}</td>
                    <td className="py-3">
                      {r.restocked ? <Badge variant="outline">أُعيد للمخزون</Badge> : <Badge variant="secondary">تالف</Badge>}
                    </td>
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
