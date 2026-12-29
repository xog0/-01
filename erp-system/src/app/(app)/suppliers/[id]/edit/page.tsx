import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AccessDenied } from "@/components/layout/access-denied";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { getSupplier } from "@/lib/purchases/queries";
import { SupplierForm } from "../../supplier-form";
import { DeleteSupplierButton } from "../../delete-supplier-button";

export const metadata: Metadata = { title: "تعديل مورّد | نظام ERP" };

export default async function EditSupplierPage({ params }: PageProps<"/suppliers/[id]/edit">) {
  const user = await requireUser();
  if (!can(user, "suppliers.manage")) return <AccessDenied />;

  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const supplier = await getSupplier(id);
  if (!supplier) notFound();

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">تعديل: {supplier.name}</CardTitle>
          <CardDescription>{supplier._count.orders} أمر شراء</CardDescription>
        </CardHeader>
        <CardContent>
          <SupplierForm supplier={supplier} />
        </CardContent>
      </Card>

      {supplier._count.orders === 0 && (
        <Card>
          <CardContent>
            <DeleteSupplierButton id={supplier.id} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
