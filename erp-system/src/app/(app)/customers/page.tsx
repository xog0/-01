import type { Metadata } from "next";
import Link from "next/link";

import { AccessDenied } from "@/components/layout/access-denied";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { listCustomers } from "@/lib/sales/queries";
import { CustomerForm } from "./customer-form";

export const metadata: Metadata = { title: "العملاء | نظام ERP" };

export default async function CustomersPage() {
  const user = await requireUser();
  if (!can(user, "customers.read")) return <AccessDenied />;

  const customers = await listCustomers();
  const canManage = can(user, "customers.manage");
  const canSeeInvoices = can(user, "sales.read");

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <h1 className="text-2xl font-bold">العملاء</h1>

      {canManage && (
        <Card>
          <CardHeader>
            <CardTitle>إضافة عميل</CardTitle>
          </CardHeader>
          <CardContent>
            <CustomerForm />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{customers.length} عميل</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-muted-foreground">
              <tr className="border-b">
                <th className="py-2 text-start font-medium">الاسم</th>
                <th className="py-2 text-start font-medium">الهاتف</th>
                <th className="py-2 text-start font-medium">البريد</th>
                <th className="py-2 text-start font-medium">الفواتير</th>
                {canManage && <th className="py-2" />}
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id} className="border-b last:border-0">
                  <td className="py-3 font-medium">{c.name}</td>
                  <td className="py-3">
                    <bdi>{c.phone ?? "—"}</bdi>
                  </td>
                  <td className="py-3">
                    <bdi>{c.email ?? "—"}</bdi>
                  </td>
                  <td className="py-3">
                    {canSeeInvoices && c._count.invoices > 0 ? (
                      <Link href={`/sales?q=${encodeURIComponent(c.name)}`} className="hover:underline">
                        {c._count.invoices}
                      </Link>
                    ) : (
                      c._count.invoices
                    )}
                  </td>
                  {canManage && (
                    <td className="py-3 text-end">
                      <Link href={`/customers/${c.id}/edit`} className="text-sm hover:underline">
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
