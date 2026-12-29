import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { AlertTriangle, LayoutDashboard, ShoppingCart, Truck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatCurrency, formatQty } from "@/lib/inventory/format";
import { fromCents } from "@/lib/money";
import { getHomeStats } from "@/lib/reports/queries";

async function isDatabaseConnected() {
  try {
    await db.$queryRaw`SELECT 1`;
    return true;
  } catch (error) {
    console.error("Database health check failed", error);
    return false;
  }
}

async function DatabaseStatus() {
  // Run the check on each request, not once at build time.
  await connection();
  const connected = await isDatabaseConnected();

  return connected ? (
    <Badge className="bg-success text-white">متصلة</Badge>
  ) : (
    <Badge variant="destructive">غير متصلة</Badge>
  );
}

export default async function HomePage() {
  const user = await requireUser();
  const perms = {
    sales: can(user, "sales.read"),
    inventory: can(user, "inventory.read"),
    purchases: can(user, "purchases.read"),
  };
  // Each card is shown (and queried) only for users allowed to see it.
  const stats = await getHomeStats(perms);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">أهلاً، {user.name} 👋</h1>
        <p className="mt-1 text-muted-foreground">{user.role?.label ?? "بدون دور"}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.todaySales && (
          <QuickCard href="/sales" icon={<ShoppingCart className="size-4" aria-hidden />} title="مبيعات اليوم">
            <p className="text-2xl font-bold tabular-nums">{formatCurrency(fromCents(stats.todaySales.valueCents))}</p>
            <p className="text-sm text-muted-foreground">{formatQty(stats.todaySales.count)} فاتورة</p>
          </QuickCard>
        )}
        {stats.lowStock !== null && (
          <QuickCard
            href={stats.lowStock > 0 ? "/reports/low-stock" : "/inventory"}
            icon={<AlertTriangle className="size-4" aria-hidden />}
            title="أصناف تحت حد الطلب"
          >
            <p className={`text-2xl font-bold tabular-nums ${stats.lowStock > 0 ? "text-destructive" : ""}`}>
              {formatQty(stats.lowStock)}
            </p>
            <p className="text-sm text-muted-foreground">{stats.lowStock > 0 ? "اضغط لعرض النواقص" : "لا نواقص"}</p>
          </QuickCard>
        )}
        {stats.openOrders !== null && (
          <QuickCard href="/purchases?status=OPEN" icon={<Truck className="size-4" aria-hidden />} title="أوامر شراء بانتظار الاستلام">
            <p className="text-2xl font-bold tabular-nums">{formatQty(stats.openOrders)}</p>
            <p className="text-sm text-muted-foreground">أمر مفتوح</p>
          </QuickCard>
        )}
        {can(user, "reports.read") && (
          <QuickCard href="/dashboard" icon={<LayoutDashboard className="size-4" aria-hidden />} title="لوحة التحكم">
            <p className="text-sm text-muted-foreground">مبيعات الشهر، الرسم البياني، وأعلى الأصناف والعملاء</p>
          </QuickCard>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>حالة النظام</CardTitle>
          <CardDescription>قاعدة البيانات</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-between">
          <span>الاتصال</span>
          <Suspense fallback={<Badge variant="outline">جارٍ الفحص…</Badge>}>
            <DatabaseStatus />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}

function QuickCard({ href, icon, title, children }: { href: string; icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="group rounded-xl focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
      <Card className="h-full gap-2 py-5 transition-colors group-hover:border-foreground/20">
        <CardContent className="flex flex-col gap-1">
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            {icon}
            {title}
          </p>
          {children}
        </CardContent>
      </Card>
    </Link>
  );
}
