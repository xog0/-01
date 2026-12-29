import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AccessDenied } from "@/components/layout/access-denied";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { getCustomer } from "@/lib/sales/queries";
import { CustomerForm } from "../../customer-form";
import { DeleteCustomerButton } from "../../delete-customer-button";

export const metadata: Metadata = { title: "تعديل عميل | نظام ERP" };

export default async function EditCustomerPage({ params }: PageProps<"/customers/[id]/edit">) {
  const user = await requireUser();
  if (!can(user, "customers.manage")) return <AccessDenied />;

  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const customer = await getCustomer(id);
  if (!customer) notFound();

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">تعديل: {customer.name}</CardTitle>
          <CardDescription>{customer._count.invoices} فاتورة</CardDescription>
        </CardHeader>
        <CardContent>
          <CustomerForm customer={customer} />
        </CardContent>
      </Card>

      {customer._count.invoices === 0 && (
        <Card>
          <CardContent>
            <DeleteCustomerButton id={customer.id} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
