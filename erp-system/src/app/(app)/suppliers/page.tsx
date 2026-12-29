import type { Metadata } from "next";
import Link from "next/link";

import { AccessDenied } from "@/components/layout/access-denied";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { listSuppliers } from "@/lib/purchases/queries";
import { SupplierForm } from "./supplier-form";

export const metadata: Metadata = { title: "الموردون | نظام ERP" };

export default async function SuppliersPage() {
  const user = await requireUser();
  if (!can(user, "suppliers.read")) return <AccessDenied />;

  const suppliers = await listSuppliers();
  const canManage = can(user, "suppliers.manage");
  const canSeeOrders = can(user, "purchases.read");

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <h1 className="text-2xl font-bold">الموردون</h1>

      {canManage && (
        <Card>
          <CardHeader>
            <CardTitle>إضافة مورّد</CardTitle>
          </CardHeader>
          <CardContent>
            <SupplierForm />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{suppliers.length} مورّد</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-muted-foreground">
              <tr className="border-b">
                <th className="py-2 text-start font-medium">الاسم</th>
                <th className="py-2 text-start font-medium">الهاتف</th>
                <th className="py-2 text-start font-medium">البريد</th>
                <th className="py-2 text-start font-medium">أوامر الشراء</th>
                {canManage && <th className="py-2" />}
              </tr>
            </thead>
            <tbody>
              {suppliers.map((c) => (
                <tr key={c.id} className="border-b last:border-0">
                  <td className="py-3 font-medium">{c.name}</td>
                  <td className="py-3">
                    <bdi>{c.phone ?? "—"}</bdi>
                  </td>
                  <td className="py-3">
                    <bdi>{c.email ?? "—"}</bdi>
                  </td>
                  <td className="py-3">
                    {canSeeOrders && c._count.orders > 0 ? (
                      <Link href={`/purchases?q=${encodeURIComponent(c.name)}`} className="hover:underline">
                        {c._count.orders}
                      </Link>
                    ) : (
                      c._count.orders
                    )}
                  </td>
                  {canManage && (
                    <td className="py-3 text-end">
                      <Link href={`/suppliers/${c.id}/edit`} className="text-sm hover:underline">
                        تعديل
                      </Link>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
