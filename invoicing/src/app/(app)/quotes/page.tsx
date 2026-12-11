import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { Badge, EmptyState, Flash, Money, PageHeader } from "@/components/ui";
import { QUOTE_STATUS } from "@/lib/labels";
import { gregorian } from "@/lib/format";
import type { QuoteStatus } from "@/lib/types";

export const metadata = { title: "عروض الأسعار" };

export default async function QuotesPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; ok?: string; error?: string }> }) {
  const sp = await searchParams;
  const { supabase, isAdmin } = await requireUser();
  let query = supabase.from("quotes")
    .select("id,number,status,issue_date,valid_until,total,customer:customers(name_ar),creator:profiles!quotes_created_by_fkey(full_name)")
    .order("created_at", { ascending: false }).limit(200);
  if (sp.status && sp.status in QUOTE_STATUS) query = query.eq("status", sp.status);
  if (sp.q) query = query.ilike("number", `%${sp.q.replace(/[%,()]/g, "")}%`);
  const { data: quotes } = await query;

  return (
    <>
      <PageHeader title="عروض الأسعار" actions={<Link href="/quotes/new" className="btn-primary">+ عرض سعر جديد</Link>} />
      <Flash ok={sp.ok} error={sp.error} />
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={sp.q} placeholder="رقم العرض" className="input max-w-xs" />
        <select name="status" defaultValue={sp.status ?? ""} className="input w-40">
          <option value="">كل الحالات</option>
          {Object.entries(QUOTE_STATUS).map(([k, v]) => <option key={k} value={k}>{v.ar}</option>)}
        </select>
        <button className="btn-secondary">تصفية</button>
      </form>
      {!quotes?.length ? <EmptyState title="لا توجد عروض أسعار" action={<Link href="/quotes/new" className="btn-primary">أنشئ عرض سعر</Link>} /> : (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead><tr><th>الرقم</th><th>العميل</th><th>التاريخ</th><th>صالح حتى</th><th>الحالة</th>{isAdmin && <th>المندوب</th>}<th className="text-end">الإجمالي</th></tr></thead>
            <tbody>
              {quotes.map((q) => {
                const s = QUOTE_STATUS[q.status as QuoteStatus];
                const customer = q.customer as unknown as { name_ar: string } | null;
                const creator = q.creator as unknown as { full_name: string } | null;
                return (
                  <tr key={q.id} className="hover:bg-slate-50">
                    <td><Link href={`/quotes/${q.id}`} className="num font-medium text-brand-700 hover:underline">{q.number}</Link></td>
                    <td>{customer?.name_ar}</td>
                    <td className="num">{gregorian(q.issue_date)}</td>
                    <td className="num">{gregorian(q.valid_until)}</td>
                    <td><Badge tone={s.tone}>{s.ar}</Badge></td>
                    {isAdmin && <td className="text-slate-600">{creator?.full_name}</td>}
                    <td className="text-end"><Money value={q.total} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
