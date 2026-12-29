import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Truck } from "lucide-react";

import { AccessDenied } from "@/components/layout/access-denied";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { formatDateTime, formatMoney } from "@/lib/inventory/format";
import { listPurchaseOrders } from "@/lib/purchases/queries";
import { purchaseFiltersSchema } from "@/lib/purchases/schemas";
import { PurchaseStatusBadge, STATUS_LABELS } from "./status-badge";

export const metadata: Metadata = { title: "المشتريات | نظام ERP" };

export default async function PurchasesPage({ searchParams }: PageProps<"/purchases">) {
  const user = await requireUser();
  if (!can(user, "purchases.read")) return <AccessDenied />;

  const filters = purchaseFiltersSchema.parse(await searchParams);
  const orders = await listPurchaseOrders(filters);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">أوامر الشراء</h1>
        <div className="flex gap-2">
          {can(user, "suppliers.read") && (
            <Button asChild variant="outline">
              <Link href="/suppliers">
                <Truck aria-hidden />
                الموردون
              </Link>
            </Button>
          )}
          {can(user, "purchases.create") && (
            <Button asChild>
              <Link href="/purchases/new">
                <Plus aria-hidden />
                أمر شراء جديد
              </Link>
            </Button>
          )}
        </div>
      </div>

      <form className="flex flex-wrap gap-3" role="search">
        <Input name="q" defaultValue={filters.q} placeholder="رقم الأمر أو اسم المورّد" className="w-64" aria-label="بحث" />
        <NativeSelect name="status" defaultValue={filters.status ?? ""} className="w-40" aria-label="الحالة">
          <option value="">كل الحالات</option>
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </NativeSelect>
        <Button type="submit" variant="secondary">
          تطبيق
        </Button>
        {(filters.q || filters.status) && (
          <Button asChild variant="ghost">
            <Link href="/purchases">مسح</Link>
          </Button>
        )}
      </form>

      <Card>
        <CardContent className="overflow-x-auto">
          {orders.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">لا توجد أوامر شراء.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-muted-foreground">
                <tr className="border-b">
                  <th className="py-2 text-start font-medium">رقم الأمر</th>
                  <th className="py-2 text-start font-medium">التاريخ</th>
                  <th className="py-2 text-start font-medium">المورّد</th>
                  <th className="py-2 text-start font-medium">البنود</th>
                  <th className="py-2 text-start font-medium">الإجمالي</th>
                  <th className="py-2 text-start font-medium">الحالة</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-b last:border-0">
                    <td className="py-3 font-mono text-xs">
                      <Link href={`/purchases/${o.id}`} className="font-medium hover:underline">
                        <bdi>{o.number}</bdi>
                      </Link>
                    </td>
                    <td className="py-3 whitespace-nowrap">{formatDateTime(o.date)}</td>
                    <td className="py-3">{o.supplier.name}</td>
                    <td className="py-3">{o._count.items}</td>
                    <td className="py-3 font-semibold">{formatMoney(o.total)}</td>
                    <td className="py-3">
                      <PurchaseStatusBadge status={o.status} />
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
