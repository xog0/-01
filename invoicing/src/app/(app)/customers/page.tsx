import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { Badge, EmptyState, Flash, PageHeader } from "@/components/ui";
import { CUSTOMER_TYPE } from "@/lib/labels";
import type { Customer } from "@/lib/types";

export const metadata = { title: "العملاء" };

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; type?: string; ok?: string; error?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireUser();
  let query = supabase.from("customers").select("*").order("name_ar").limit(200);
  if (sp.q) {
    const q = sp.q.replace(/[%,()]/g, " ").trim();
    query = query.or(`name_ar.ilike.%${q}%,name_en.ilike.%${q}%,vat_number.ilike.%${q}%,phone.ilike.%${q}%`);
  }
  if (sp.type === "company" || sp.type === "individual") query = query.eq("type", sp.type);
  const { data: customers } = await query.returns<Customer[]>();

  return (
    <>
      <PageHeader title="العملاء" actions={<Link href="/customers/new" className="btn-primary">+ عميل جديد</Link>} />
      <Flash ok={sp.ok} error={sp.error} />
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={sp.q} placeholder="بحث بالاسم أو الرقم الضريبي أو الجوال" className="input max-w-sm" />
        <select name="type" defaultValue={sp.type ?? ""} className="input w-36">
          <option value="">كل الأنواع</option><option value="company">شركات</option><option value="individual">أفراد</option>
        </select>
        <button className="btn-secondary">بحث</button>
      </form>
      {!customers?.length ? (
        <EmptyState title="لا يوجد عملاء بعد" action={<Link href="/customers/new" className="btn-primary">أضف أول عميل</Link>} />
      ) : (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead><tr><th>الاسم</th><th>النوع</th><th>الرقم الضريبي</th><th>الجوال</th><th>البريد</th></tr></thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td><Link href={`/customers/${c.id}`} className="font-medium text-brand-700 hover:underline">{c.name_ar}</Link>
                    {c.name_en && <div className="text-xs text-slate-500" dir="ltr">{c.name_en}</div>}</td>
                  <td><Badge tone={c.type === "company" ? "blue" : "gray"}>{CUSTOMER_TYPE[c.type]}</Badge></td>
                  <td className="num">{c.vat_number ?? "—"}</td>
                  <td className="num">{c.phone ?? "—"}</td>
                  <td dir="ltr" className="text-end">{c.email ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
