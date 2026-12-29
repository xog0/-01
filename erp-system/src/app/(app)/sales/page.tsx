import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Undo2 } from "lucide-react";

import { AccessDenied } from "@/components/layout/access-denied";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { formatDateTime, formatMoney } from "@/lib/inventory/format";
import { listInvoices } from "@/lib/sales/queries";
import { invoiceFiltersSchema } from "@/lib/sales/schemas";

export const metadata: Metadata = { title: "المبيعات | نظام ERP" };

export default async function SalesPage({ searchParams }: PageProps<"/sales">) {
  const user = await requireUser();
  if (!can(user, "sales.read")) return <AccessDenied />;

  const { q } = invoiceFiltersSchema.parse(await searchParams);
  const invoices = await listInvoices(q);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">فواتير البيع</h1>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/sales/returns">
              <Undo2 aria-hidden />
              المرتجعات
            </Link>
          </Button>
          {can(user, "sales.create") && (
            <Button asChild>
              <Link href="/sales/new">
                <Plus aria-hidden />
                فاتورة جديدة
              </Link>
            </Button>
          )}
        </div>
      </div>

      <form className="flex gap-3" role="search">
        <Input name="q" defaultValue={q} placeholder="رقم الفاتورة أو اسم العميل" className="w-64" aria-label="بحث" />
        <Button type="submit" variant="secondary">
          بحث
        </Button>
        {q && (
          <Button asChild variant="ghost">
            <Link href="/sales">مسح</Link>
          </Button>
        )}
      </form>

      <Card>
        <CardContent className="overflow-x-auto">
          {invoices.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">لا توجد فواتير.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-muted-foreground">
                <tr className="border-b">
                  <th className="py-2 text-start font-medium">رقم الفاتورة</th>
                  <th className="py-2 text-start font-medium">التاريخ</th>
                  <th className="py-2 text-start font-medium">العميل</th>
                  <th className="py-2 text-start font-medium">البنود</th>
                  <th className="py-2 text-start font-medium">الإجمالي</th>
                  <th className="py-2 text-start font-medium">بواسطة</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id} className="border-b last:border-0">
                    <td className="py-3 font-mono text-xs">
                      <Link href={`/sales/${inv.id}`} className="font-medium hover:underline">
                        <bdi>{inv.number}</bdi>
                      </Link>
                    </td>
                    <td className="py-3 whitespace-nowrap">{formatDateTime(inv.date)}</td>
                    <td className="py-3">{inv.customer.name}</td>
                    <td className="py-3">{inv._count.items}</td>
                    <td className="py-3 font-semibold">{formatMoney(inv.total)}</td>
                    <td className="py-3 text-muted-foreground">{inv.user?.name ?? "—"}</td>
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
