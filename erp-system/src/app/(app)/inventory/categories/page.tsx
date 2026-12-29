import type { Metadata } from "next";
import Link from "next/link";

import { AccessDenied } from "@/components/layout/access-denied";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { listCategories } from "@/lib/inventory/queries";
import { CategoryForm } from "./category-form";

export const metadata: Metadata = { title: "التصنيفات | نظام ERP" };

export default async function CategoriesPage() {
  const user = await requireUser();
  if (!can(user, "inventory.read")) return <AccessDenied />;

  const categories = await listCategories();

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <Link href="/inventory" className="text-sm text-muted-foreground hover:underline">
          ← المخزون
        </Link>
        <h1 className="mt-1 text-2xl font-bold">التصنيفات</h1>
      </div>

      {can(user, "inventory.create") && (
        <Card>
          <CardContent>
            <CategoryForm />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{categories.length} تصنيف</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {categories.map((c) => (
              <li key={c.id} className="flex items-center justify-between py-2">
                <Link href={`/inventory?category=${c.id}`} className="hover:underline">
                  {c.name}
                </Link>
                <span className="text-sm text-muted-foreground">{c._count.products} صنف</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
