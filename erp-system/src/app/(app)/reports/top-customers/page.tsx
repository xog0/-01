import type { Metadata } from "next";
import Link from "next/link";

import { AccessDenied } from "@/components/layout/access-denied";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { formatDateTime, formatMoney, formatQty } from "@/lib/inventory/format";
import { fromCents } from "@/lib/money";
import { getTopCustomers, type CustomerPeriod } from "@/lib/reports/queries";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "أعلى العملاء | نظام ERP" };

const PERIODS: Record<CustomerPeriod, string> = { month: "هذا الشهر", year: "هذه السنة", all: "كل الفترات" };

export default async function TopCustomersPage({ searchParams }: PageProps<"/reports/top-customers">) {
  const user = await requireUser();
  if (!can(user, "reports.read")) return <AccessDenied />;

  const requested = (await searchParams).period;
  const period: CustomerPeriod =
    typeof requested === "string" && Object.hasOwn(PERIODS, requested) ? (requested as CustomerPeriod) : "month";
  const rows = await getTopCustomers(period);
  const grandCents = rows.reduce((sum, r) => sum + r.totalCents, 0);
  const canSeeInvoices = can(user, "sales.read");

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/dashboard" className="text-sm text-muted-foreground hover:underline">
            ← لوحة التحكم
          </Link>
          <h1 className="mt-1 text-2xl font-bold">أعلى العملاء</h1>
        </div>
        <div className="flex rounded-md border p-0.5 text-sm" role="group" aria-label="الفترة">
          {(Object.keys(PERIODS) as CustomerPeriod[]).map((p) => (
            <Link
              key={p}
              href={`/reports/top-customers?period=${p}`}
              aria-current={p === period ? "page" : undefined}
              className={cn("rounded px-3 py-1", p === period ? "bg-secondary font-medium" : "text-muted-foreground hover:text-foreground")}
            >
              {PERIODS[p]}
            </Link>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>أعلى 10 عملاء — {PERIODS[period]}</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {rows.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">لا مبيعات في هذه الفترة.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-muted-foreground">
                <tr className="border-b">
                  <th className="w-8 py-2 text-start font-medium">#</th>
                  <th className="py-2 text-start font-medium">العميل</th>
                  <th className="py-2 text-start font-medium">المشتريات</th>
                  <th className="py-2 text-start font-medium">النسبة</th>
                  <th className="py-2 text-start font-medium">الفواتير</th>
                  <th className="py-2 text-start font-medium">آخر فاتورة</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const share = grandCents > 0 ? Math.round((r.totalCents / grandCents) * 100) : 0;
                  return (
                    <tr key={r.customerId} className="border-b last:border-0">
                      <td className="py-3 text-muted-foreground">{i + 1}</td>
                      <td className="py-3 font-medium">
                        {canSeeInvoices ? (
                          <Link href={`/sales?q=${encodeURIComponent(r.customer.name)}`} className="hover:underline">
                            {r.customer.name}
                          </Link>
                        ) : (
                          r.customer.name
                        )}
                      </td>
                      <td className="py-3 font-semibold tabular-nums">{formatMoney(fromCents(r.totalCents))}</td>
                      <td className="py-3">
                        <div className="flex items-center gap-2">
                          {/* Thin bar: share of the listed customers' total */}
                          <div className="h-2 w-24 rounded-full bg-muted" aria-hidden>
                            <div className="h-2 rounded-full bg-chart-1" style={{ width: `${share}%` }} />
                          </div>
                          <span className="tabular-nums text-muted-foreground">{share}%</span>
                        </div>
                      </td>
                      <td className="py-3 tabular-nums">{formatQty(r.count)}</td>
                      <td className="py-3 whitespace-nowrap text-muted-foreground">{formatDateTime(r.lastDate)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
