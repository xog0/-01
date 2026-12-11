import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { Badge, Flash, Money, PageHeader } from "@/components/ui";
import { UNITS, unitLabel } from "@/lib/labels";
import type { Product } from "@/lib/types";
import { saveProduct } from "./actions";

export const metadata = { title: "المنتجات" };

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ edit?: string; ok?: string; error?: string; q?: string }> }) {
  const sp = await searchParams;
  const { supabase, isAdmin } = await requireUser();
  let query = supabase.from("products").select("*").order("is_active", { ascending: false }).order("name_ar");
  if (sp.q) {
    const q = sp.q.replace(/[%,()]/g, " ").trim();
    query = query.or(`name_ar.ilike.%${q}%,name_en.ilike.%${q}%,sku.ilike.%${q}%`);
  }
  const { data: products } = await query.returns<Product[]>();
  const editing = sp.edit ? products?.find((p) => p.id === sp.edit) : undefined;

  return (
    <>
      <PageHeader title="المنتجات" subtitle={!isAdmin ? "إدارة المنتجات متاحة للمدير" : undefined} />
      <Flash ok={sp.ok} error={sp.error} />

      {isAdmin && (
        <form action={saveProduct} className="card mb-6 grid gap-3 p-4 md:grid-cols-6" key={editing?.id ?? "new"}>
          {editing && <input type="hidden" name="id" value={editing.id} />}
          <div className="md:col-span-2"><label className="label">الاسم بالعربية *</label><input name="name_ar" required defaultValue={editing?.name_ar} className="input" /></div>
          <div className="md:col-span-2"><label className="label">الاسم بالإنجليزية</label><input name="name_en" defaultValue={editing?.name_en ?? ""} className="input" dir="ltr" /></div>
          <div><label className="label">الرمز (SKU)</label><input name="sku" defaultValue={editing?.sku ?? ""} className="input" dir="ltr" /></div>
          <div><label className="label">سعر الوحدة (ر.س) *</label><input name="unit_price" type="number" step="0.01" min="0" required defaultValue={editing?.unit_price} className="input num" /></div>
          <div><label className="label">الوحدة</label>
            <select name="unit" defaultValue={editing?.unit ?? "piece"} className="input">
              {Object.entries(UNITS).map(([k, v]) => <option key={k} value={k}>{v.ar} / {v.en}</option>)}
            </select></div>
          <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" name="is_taxable" defaultChecked={editing?.is_taxable ?? true} className="h-4 w-4" /> خاضع للضريبة 15%</label>
          <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" name="is_active" defaultChecked={editing?.is_active ?? true} className="h-4 w-4" /> نشط</label>
          <div className="flex items-end gap-2 md:col-span-3">
            <button className="btn-primary">{editing ? "حفظ التعديل" : "+ إضافة منتج"}</button>
            {editing && <Link href="/products" className="btn-ghost">إلغاء</Link>}
          </div>
        </form>
      )}

      <form className="mb-4"><input name="q" defaultValue={sp.q} placeholder="بحث…" className="input max-w-sm" /></form>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>المنتج</th><th>الرمز</th><th>الوحدة</th><th>الضريبة</th><th className="text-end">السعر</th><th></th></tr></thead>
          <tbody>
            {(products ?? []).map((p) => (
              <tr key={p.id} className={p.is_active ? "" : "opacity-50"}>
                <td><div className="font-medium">{p.name_ar}</div>{p.name_en && <div className="text-xs text-slate-500" dir="ltr">{p.name_en}</div>}</td>
                <td className="num">{p.sku ?? "—"}</td>
                <td>{unitLabel(p.unit)}</td>
                <td>{p.is_taxable ? <Badge tone="blue">15%</Badge> : <Badge>معفى</Badge>}</td>
                <td className="text-end"><Money value={p.unit_price} /></td>
                <td>{isAdmin && <Link href={`/products?edit=${p.id}`} className="text-sm text-brand-700 hover:underline">تعديل</Link>}</td>
              </tr>
            ))}
            {!products?.length && <tr><td colSpan={6} className="p-8 text-center text-slate-500">لا توجد منتجات</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
