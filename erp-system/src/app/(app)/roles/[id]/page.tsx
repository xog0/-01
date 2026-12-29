import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Lock } from "lucide-react";

import { AccessDenied } from "@/components/layout/access-denied";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BUILT_IN_ROLES, can, LOCKED_ROLE } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { getRole } from "@/lib/roles/queries";
import { RoleForm } from "../role-form";
import { DeleteRoleButton } from "./delete-role-button";

export const metadata: Metadata = { title: "تعديل دور | نظام ERP" };

const DONE: Record<string, string> = { created: "تم إنشاء الدور.", updated: "تم حفظ التعديلات. تسري على المستخدمين فوراً." };

export default async function EditRolePage({ params, searchParams }: PageProps<"/roles/[id]">) {
  const user = await requireUser();
  if (!can(user, "users.manage")) return <AccessDenied />;

  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const role = await getRole(id);
  if (!role) notFound();

  const done = (await searchParams).done;
  const doneMessage = typeof done === "string" && Object.hasOwn(DONE, done) ? DONE[done] : undefined;
  const builtIn = (BUILT_IN_ROLES as string[]).includes(role.name);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <Link href="/roles" className="text-sm text-muted-foreground hover:underline">
          ← الأدوار
        </Link>
        <h1 className="mt-1 text-2xl font-bold">{role.label}</h1>
      </div>

      {doneMessage && (
        <p role="status" className="flex items-center gap-2 rounded-md border border-success/30 bg-success/5 px-4 py-2 text-sm text-success">
          <CheckCircle2 className="size-4" aria-hidden />
          {doneMessage}
        </p>
      )}

      {role.name === LOCKED_ROLE ? (
        <Card>
          <CardContent className="flex items-center gap-3 text-sm">
            <Lock className="size-5 text-muted-foreground" aria-hidden />
            دور مدير النظام مقفل ويملك كل الصلاحيات دائماً، حتى لا يفقد أحد القدرة على إدارة النظام.
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>تعديل الدور</CardTitle>
            <CardDescription>مسند إلى {role.users} مستخدم. التعديل يسري عليهم فوراً.</CardDescription>
          </CardHeader>
          <CardContent>
            <RoleForm role={role} />
          </CardContent>
        </Card>
      )}

      {!builtIn && (
        <Card>
          <CardHeader>
            <CardTitle>حذف الدور</CardTitle>
            <CardDescription>
              {role.users > 0 ? `غيّر أدوار المستخدمين (${role.users}) أولاً، ثم احذفه.` : "لا يوجد مستخدمون على هذا الدور."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DeleteRoleButton id={role.id} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
