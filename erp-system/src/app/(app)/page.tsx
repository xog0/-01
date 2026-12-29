import { Suspense } from "react";
import { connection } from "next/server";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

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

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">أهلاً، {user.name} 👋</h1>
        <p className="mt-1 text-muted-foreground">
          أساس النظام جاهز. الأقسام في القائمة الجانبية ستُفعَّل مرحلة بعد مرحلة.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>حالة النظام</CardTitle>
          <CardDescription>المرحلة 1: تسجيل الدخول</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-between">
          <span>قاعدة البيانات</span>
          <Suspense fallback={<Badge variant="outline">جارٍ الفحص…</Badge>}>
            <DatabaseStatus />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}
