import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Lock, Plus } from "lucide-react";

import { AccessDenied } from "@/components/layout/access-denied";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { can, LOCKED_ROLE, PERMISSIONS, type Permission } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { listRolesWithCounts } from "@/lib/roles/queries";

export const metadata: Metadata = { title: "الأدوار | نظام ERP" };

export default async function RolesPage({ searchParams }: PageProps<"/roles">) {
  const user = await requireUser();
  if (!can(user, "users.read")) return <AccessDenied />;

  const roles = await listRolesWithCounts();
  const canManage = can(user, "users.manage");
  const deleted = (await searchParams).done === "deleted";

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">الأدوار والصلاحيات</h1>
          <p className="text-sm text-muted-foreground">كل مستخدم له دور، وكل دور يحدد ما يستطيع رؤيته وفعله.</p>
        </div>
        {canManage && (
          <Button asChild>
            <Link href="/roles/new">
              <Plus aria-hidden />
              دور جديد
            </Link>
          </Button>
        )}
      </div>

      {deleted && (
        <p role="status" className="flex items-center gap-2 rounded-md border border-success/30 bg-success/5 px-4 py-2 text-sm text-success">
          <CheckCircle2 className="size-4" aria-hidden />
          تم حذف الدور.
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {roles.map((role) => (
          <Card key={role.id}>
            <CardHeader className="flex items-start justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2">
                  {role.label}
                  {role.name === LOCKED_ROLE && <Lock className="size-4 text-muted-foreground" aria-label="مقفل" />}
                </CardTitle>
                <CardDescription>
                  <bdi className="font-mono">{role.name}</bdi> · {role.users} مستخدم · {role.permissions.length} صلاحية
                </CardDescription>
              </div>
              {canManage && role.name !== LOCKED_ROLE && (
                <Button asChild variant="outline" size="sm">
                  <Link href={`/roles/${role.id}`}>تعديل</Link>
                </Button>
              )}
            </CardHeader>
            <CardContent>
              <ul className="flex flex-wrap gap-1.5">
                {role.permissions.map((key) => (
                  <li key={key}>
                    <Badge variant="outline" title={key}>
                      {PERMISSIONS[key as Permission] ?? key}
                    </Badge>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
