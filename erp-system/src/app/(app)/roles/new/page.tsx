import type { Metadata } from "next";

import { AccessDenied } from "@/components/layout/access-denied";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { RoleForm } from "../role-form";

export const metadata: Metadata = { title: "دور جديد | نظام ERP" };

export default async function NewRolePage() {
  const user = await requireUser();
  if (!can(user, "users.manage")) return <AccessDenied />;

  return (
    <Card className="mx-auto w-full max-w-5xl">
      <CardHeader>
        <CardTitle className="text-xl">دور جديد</CardTitle>
        <CardDescription>اختيار أي إجراء في قسم يمنح صلاحية العرض في نفس القسم تلقائياً.</CardDescription>
      </CardHeader>
      <CardContent>
        <RoleForm />
      </CardContent>
    </Card>
  );
}
