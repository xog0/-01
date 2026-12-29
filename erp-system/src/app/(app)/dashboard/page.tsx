import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowDownRight, ArrowUpRight } from "lucide-react";

import { AccessDenied } from "@/components/layout/access-denied";
import { ColumnChart } from "@/components/charts/column-chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { formatCurrency, formatMoney, formatQty } from "@/lib/inventory/format";
import { fromCents } from "@/lib/money";
import { dailyPoints, monthName, monthlyPoints } from "@/lib/reports/labels";
import { getSalesDashboard } from "@/lib/reports/queries";
import { percentChange } from "@/lib/reports/time";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "لوحة التحكم | نظام ERP" };

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const user = await requireUser();
  if (!can(user, "reports.read")) return <AccessDenied />;

  const range = (await searchParams).range === "12m" ? "12m" : "30d";
  const data = await getSalesDashboard();
  const { thisMonth, previousMonth } = data;
  const change = percentChange(thisMonth.totalCents, previousMonth.totalCents);
  const avgCents = thisMonth.count > 0 ? Math.round(thisMonth.totalCents / thisMonth.count) : 0;
  const points = range === "12m" ? monthlyPoints(data.monthly) : dailyPoints(data.daily);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">لوحة التحكم</h1>
          <p className="text-sm text-muted-foreground">
            {monthName(thisMonth.key)} · المنطقة الزمنية: <bdi>{data.timeZone}</bdi>
          </p>
        </div>
        <nav className="flex gap-3 text-sm" aria-label="التقارير">
          {can(user, "inventory.read") && (
            <Link href="/reports/low-stock" className="underline-offset-2 hover:underline">
              تقرير النواقص
            </Link>
          )}
          <Link href="/reports/top-customers" className="underline-offset-2 hover:underline">
            أعلى العملاء
          </Link>
        </nav>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="gap-2 py-5 sm:col-span-2 lg:col-span-1">
          <CardContent>
            <p className="text-sm text-muted-foreground">صافي مبيعات الشهر</p>
            <p className="text-3xl font-bold tabular-nums">{formatCurrency(fromCents(thisMonth.totalCents))}</p>
            <Change value={change} previous={formatMoney(fromCents(previousMonth.totalCents))} />
            {thisMonth.returnsCents > 0 && (
              <p className="text-xs text-muted-foreground">بعد خصم مرتجعات {formatMoney(fromCents(thisMonth.returnsCents))}</p>
            )}
          </CardContent>
        </Card>
        <Kpi label="عدد فواتير الشهر" value={formatQty(thisMonth.count)} sub={`الشهر الماضي: ${formatQty(previousMonth.count)}`} />
        <Kpi label="متوسط الفاتورة" value={formatCurrency(fromCents(avgCents))} sub="هذا الشهر" />
        <Card className={cn("gap-2 py-5", data.lowStockCount > 0 && "border-destructive/40")}>
          <CardContent>
            <p className="text-sm text-muted-foreground">أصناف تحت حد الطلب</p>
            <p className={cn("text-3xl font-bold tabular-nums", data.lowStockCount > 0 && "text-destructive")}>
              {formatQty(data.lowStockCount)}
            </p>
            {data.lowStockCount > 0 && can(user, "inventory.read") ? (
              <Link href="/reports/low-stock" className="flex items-center gap-1 text-sm text-destructive hover:underline">
                <AlertTriangle className="size-3.5" aria-hidden />
                عرض التقرير
              </Link>
            ) : (
              <p className="text-sm text-muted-foreground">كل الأصناف فوق حد الطلب</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>المبيعات</CardTitle>
            <CardDescription>{range === "12m" ? "آخر 12 شهراً" : "آخر 30 يوماً"}</CardDescription>
          </div>
          <div className="flex rounded-md border p-0.5 text-sm" role="group" aria-label="الفترة">
            <RangeLink href="/dashboard" active={range === "30d"}>30 يوماً</RangeLink>
            <RangeLink href="/dashboard?range=12m" active={range === "12m"}>12 شهراً</RangeLink>
          </div>
        </CardHeader>
        <CardContent>
          <ColumnChart points={points} title={`المبيعات ${range === "12m" ? "آخر 12 شهراً" : "آخر 30 يوماً"}`} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>أعلى الأصناف مبيعاً</CardTitle>
          <CardDescription>{monthName(thisMonth.key)} — حسب الكمية بعد المرتجعات</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {data.topProducts.length === 0 ? (
            <p className="py-6 text-center text-muted-foreground">لا مبيعات هذا الشهر بعد.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-muted-foreground">
                <tr className="border-b">
                  <th className="w-8 py-2 text-start font-medium">#</th>
                  <th className="py-2 text-start font-medium">الصنف</th>
                  <th className="py-2 text-start font-medium">الكمية المباعة</th>
                  <th className="py-2 text-start font-medium">الإيراد</th>
                </tr>
              </thead>
              <tbody>
                {data.topProducts.map((row, i) => (
                  <tr key={row.product.id} className="border-b last:border-0">
                    <td className="py-2 text-muted-foreground">{i + 1}</td>
                    <td className="py-2">
                      {can(user, "inventory.read") ? (
                        <Link href={`/inventory/${row.product.id}`} className="hover:underline">
                          {row.product.name}
                        </Link>
                      ) : (
                        row.product.name
                      )}
                    </td>
                    <td className="py-2 tabular-nums">{formatQty(row.qty)}</td>
                    <td className="py-2 tabular-nums">{formatMoney(row.revenue)}</td>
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

function Kpi({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <Card className="gap-2 py-5">
      <CardContent>
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-3xl font-bold tabular-nums">{value}</p>
        <p className="text-sm text-muted-foreground">{sub}</p>
      </CardContent>
    </Card>
  );
}

/** Change vs last month: icon + sign + words, never color alone. */
function Change({ value, previous }: { value: number | null; previous: string }) {
  if (value === null) return <p className="text-sm text-muted-foreground">لا مبيعات في الشهر الماضي للمقارنة</p>;
  const up = value >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <p className={cn("flex items-center gap-1 text-sm", up ? "text-success" : "text-destructive")}>
      <Icon className="size-4" aria-hidden />
      <bdi dir="ltr">{up ? "+" : ""}{value}%</bdi>
      <span className="text-muted-foreground">عن الشهر الماضي ({previous})</span>
    </p>
  );
}

function RangeLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn("rounded px-3 py-1", active ? "bg-secondary font-medium" : "text-muted-foreground hover:text-foreground")}
    >
      {children}
    </Link>
  );
}
