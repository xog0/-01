import type { Metadata } from "next";
import Link from "next/link";

import { AccessDenied } from "@/components/layout/access-denied";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { listCustomers, listSellableProducts } from "@/lib/sales/queries";
import { InvoiceForm } from "./invoice-form";

export const metadata: Metadata = { title: "فاتورة جديدة | نظام ERP" };

export default async function NewInvoicePage() {
  const user = await requireUser();
  if (!can(user, "sales.create")) return <AccessDenied />;

  const [customers, products] = await Promise.all([listCustomers(), listSellableProducts()]);

  return (
    <Card className="mx-auto w-full max-w-5xl">
      <CardHeader>
        <CardTitle className="text-xl">فاتورة بيع جديدة</CardTitle>
      </CardHeader>
      <CardContent>
        {customers.length === 0 ? (
          <p className="text-muted-foreground">
            لا يوجد عملاء بعد.{" "}
            <Link href="/customers" className="underline">
              أضف عميلاً أولاً
            </Link>
          </p>
        ) : (
          <InvoiceForm
            customers={customers.map(({ id, name }) => ({ id, name }))}
            products={products}
          />
        )}
      </CardContent>
    </Card>
  );
}
