import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AccessDenied } from "@/components/layout/access-denied";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { getProduct, listCategories } from "@/lib/inventory/queries";
import { ProductForm } from "../../product-form";

export const metadata: Metadata = { title: "تعديل صنف | نظام ERP" };

export default async function EditProductPage({ params }: PageProps<"/inventory/[id]/edit">) {
  const user = await requireUser();
  if (!can(user, "inventory.update")) return <AccessDenied />;

  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [product, categories] = await Promise.all([getProduct(id), listCategories()]);
  if (!product) notFound();

  return (
    <Card className="mx-auto w-full max-w-3xl">
      <CardHeader>
        <CardTitle className="text-xl">تعديل: {product.name}</CardTitle>
      </CardHeader>
      <CardContent>
        <ProductForm
          categories={categories}
          product={{
            id: product.id,
            sku: product.sku,
            name: product.name,
            categoryId: product.categoryId,
            costPrice: product.costPrice.toFixed(2),
            sellPrice: product.sellPrice.toFixed(2),
            reorderLevel: product.reorderLevel,
            isActive: product.isActive,
          }}
        />
      </CardContent>
    </Card>
  );
}
