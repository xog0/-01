import type { Metadata } from "next";
import Link from "next/link";

import { AccessDenied } from "@/components/layout/access-denied";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { listOrderableProducts, listSuppliers } from "@/lib/purchases/queries";
import { PurchaseOrderForm } from "./purchase-order-form";

export const metadata: Metadata = { title: "أمر شراء جديد | نظام ERP" };

export default async function NewPurchaseOrderPage() {
  const user = await requireUser();
  if (!can(user, "purchases.create")) return <AccessDenied />;

  const [suppliers, products] = await Promise.all([listSuppliers(), listOrderableProducts()]);

  return (
    <Card className="mx-auto w-full max-w-5xl">
      <CardHeader>
        <CardTitle className="text-xl">أمر شراء جديد</CardTitle>
      </CardHeader>
      <CardContent>
        {suppliers.length === 0 ? (
          <p className="text-muted-foreground">
            لا يوجد موردون بعد.{" "}
            <Link href="/suppliers" className="underline">
              أضف مورّداً أولاً
            </Link>
          </p>
        ) : (
          <PurchaseOrderForm suppliers={suppliers.map(({ id, name }) => ({ id, name }))} products={products} />
        )}
      </CardContent>
    </Card>
  );
}
