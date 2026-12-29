import type { Metadata } from "next";

import { AccessDenied } from "@/components/layout/access-denied";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { listCategories } from "@/lib/inventory/queries";
import { ProductForm } from "../product-form";

export const metadata: Metadata = { title: "إضافة صنف | نظام ERP" };

export default async function NewProductPage() {
  const user = await requireUser();
  if (!can(user, "inventory.create")) return <AccessDenied />;

  const categories = await listCategories();

  return (
    <Card className="mx-auto w-full max-w-3xl">
      <CardHeader>
        <CardTitle className="text-xl">إضافة صنف</CardTitle>
      </CardHeader>
      <CardContent>
        <ProductForm categories={categories} />
      </CardContent>
    </Card>
  );
}
