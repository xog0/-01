import type { Metadata } from "next";
import Link from "next/link";

import { AccessDenied } from "@/components/layout/access-denied";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { listRoles, listUsers } from "@/lib/users/queries";
import { CreateUserForm } from "./create-user-form";
import { UserRowActions } from "./user-row-actions";

export const metadata: Metadata = { title: "المستخدمون | نظام ERP" };

export default async function UsersPage() {
  const currentUser = await requireUser();
  if (!can(currentUser, "users.read")) return <AccessDenied />;

  const canManage = can(currentUser, "users.manage");
  const [users, roles] = await Promise.all([listUsers(), listRoles()]);
  const roleOptions = roles.map(({ id, description }) => ({ id, description }));

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <h1 className="text-2xl font-bold">المستخدمون والأدوار</h1>

      {canManage && (
        <Card>
          <CardHeader>
            <CardTitle>إضافة مستخدم</CardTitle>
          </CardHeader>
          <CardContent>
            <CreateUserForm roles={roleOptions} />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>المستخدمون</CardTitle>
          <CardDescription>{users.length} مستخدم</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-muted-foreground">
              <tr className="border-b text-start">
                <th className="py-2 text-start font-medium">الاسم</th>
                <th className="py-2 text-start font-medium">البريد</th>
                <th className="py-2 text-start font-medium">الدور</th>
                <th className="py-2 text-start font-medium">الحالة</th>
                {canManage && <th className="py-2 text-start font-medium">إجراءات</th>}
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-b last:border-0">
                  <td className="py-3">
                    {user.name}
                    {user.id === currentUser.id && <span className="text-muted-foreground"> (أنت)</span>}
                  </td>
                  <td className="py-3" dir="ltr">
                    <span className="block text-end">{user.email}</span>
                  </td>
                  <td className="py-3">{user.role?.description ?? "بدون دور"}</td>
                  <td className="py-3">
                    {user.isActive ? (
                      <Badge className="bg-success text-white">مفعّل</Badge>
                    ) : (
                      <Badge variant="secondary">معطّل</Badge>
                    )}
                  </td>
                  {canManage && (
                    <td className="py-3">
                      {user.id === currentUser.id ? (
                        <span className="text-xs text-muted-foreground">—</span>
                      ) : (
                        <UserRowActions
                          user={{ id: user.id, name: user.name, isActive: user.isActive, roleId: user.role?.id ?? null }}
                          roles={roleOptions}
                        />
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">
        الأدوار وصلاحياتها تُدار من{" "}
        <Link href="/roles" className="underline underline-offset-2">
          صفحة الأدوار
        </Link>
        .
      </p>
    </div>
  );
}
