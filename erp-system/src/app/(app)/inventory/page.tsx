import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, Plus, Tags } from "lucide-react";

import { AccessDenied } from "@/components/layout/access-denied";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { formatMoney, formatQty } from "@/lib/inventory/format";
import { listCategories, listProducts } from "@/lib/inventory/queries";
import { productFiltersSchema } from "@/lib/inventory/schemas";
import { isLowStock } from "@/lib/inventory/stock";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "المخزون | نظام ERP" };

export default async function InventoryPage({ searchParams }: PageProps<"/inventory">) {
  const user = await requireUser();
  if (!can(user, "inventory.read")) return <AccessDenied />;

  const filters = productFiltersSchema.parse(await searchParams);
  const [products, categories] = await Promise.all([listProducts(filters), listCategories()]);
  const showCost = can(user, "inventory.update") || can(user, "reports.read");
  const lowCount = products.filter((p) => p.isActive && isLowStock(p.stock, p.reorderLevel)).length;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">المخزون</h1>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/reports/low-stock">
              <AlertTriangle aria-hidden />
              تقرير النواقص
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/inventory/categories">
              <Tags aria-hidden />
              التصنيفات
            </Link>
          </Button>
          {can(user, "inventory.create") && (
            <Button asChild>
              <Link href="/inventory/new">
                <Plus aria-hidden />
                إضافة صنف
              </Link>
            </Button>
          )}
        </div>
      </div>

      <form className="flex flex-wrap items-end gap-3" role="search">
        <Input name="q" defaultValue={filters.q} placeholder="بحث بالاسم أو الكود" className="w-56" aria-label="بحث" />
        <NativeSelect name="category" defaultValue={filters.category ?? ""} className="w-44" aria-label="التصنيف">
          <option value="">كل التصنيفات</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </NativeSelect>
        <label className="flex h-9 items-center gap-2 text-sm">
          <input type="checkbox" name="low" value="1" defaultChecked={filters.low === "1"} className="size-4" />
          تحت حد الطلب فقط
        </label>
        <Button type="submit" variant="secondary">
          تطبيق
        </Button>
        {(filters.q || filters.category || filters.low) && (
          <Button asChild variant="ghost">
            <Link href="/inventory">مسح</Link>
          </Button>
        )}
      </form>

      {lowCount > 0 && !filters.low && (
        <p className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-4 py-2 text-sm text-destructive">
          <AlertTriangle className="size-4" aria-hidden />
          {lowCount} صنف وصل رصيده إلى حد الطلب أو أقل.
          <Link href="/inventory?low=1" className="underline">
            عرضها
          </Link>
        </p>
      )}

      <Card>
        <CardContent className="overflow-x-auto">
          {products.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">لا توجد أصناف مطابقة.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-muted-foreground">
                <tr className="border-b">
                  <th className="py-2 text-start font-medium">الكود</th>
                  <th className="py-2 text-start font-medium">الصنف</th>
                  <th className="py-2 text-start font-medium">التصنيف</th>
                  {showCost && <th className="py-2 text-start font-medium">التكلفة</th>}
                  <th className="py-2 text-start font-medium">سعر البيع</th>
                  <th className="py-2 text-start font-medium">الرصيد</th>
                  <th className="py-2 text-start font-medium">حد الطلب</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => {
                  const low = p.isActive && isLowStock(p.stock, p.reorderLevel);
                  return (
                    <tr
                      key={p.id}
                      className={cn("border-b last:border-0", low && "bg-destructive/5", !p.isActive && "opacity-50")}
                    >
                      <td className="py-3 font-mono text-xs" dir="ltr">
                        <span className="block text-end">{p.sku}</span>
                      </td>
                      <td className="py-3">
                        <Link href={`/inventory/${p.id}`} className="font-medium hover:underline">
                          {p.name}
                        </Link>
                        {!p.isActive && <Badge variant="secondary" className="ms-2">موقوف</Badge>}
                      </td>
                      <td className="py-3">{p.category.name}</td>
                      {showCost && <td className="py-3">{formatMoney(p.costPrice)}</td>}
                      <td className="py-3">{formatMoney(p.sellPrice)}</td>
                      <td className="py-3">
                        <span className={cn("font-semibold", low && "text-destructive")}>{formatQty(p.stock)}</span>
                        {low && (
                          <Badge variant="destructive" className="ms-2">
                            <AlertTriangle aria-hidden className="size-3" />
                            اطلب
                          </Badge>
                        )}
                      </td>
                      <td className="py-3 text-muted-foreground">{formatQty(p.reorderLevel)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
