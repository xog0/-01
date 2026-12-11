import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { Badge, EmptyState, Flash, Money, PageHeader } from "@/components/ui";
import { INVOICE_STATUS, INVOICE_TYPE } from "@/lib/labels";
import { gregorian } from "@/lib/format";
import type { InvoiceStatus, InvoiceType } from "@/lib/types";

export const metadata = { title: "الفواتير" };

export default async function InvoicesPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; ok?: string; error?: string }> }) {
  const sp = await searchParams;
  const { supabase, isAdmin } = await requireUser();
  let query = supabase.from("invoices")
    .select("id,number,status,invoice_type,issue_date,due_date,total,balance,customer:customers(name_ar),creator:profiles!invoices_created_by_fkey(full_name)")
    .order("created_at", { ascending: false }).limit(300);
  if (sp.status === "unpaid") query = query.in("status", ["issued", "sent", "partially_paid", "overdue"]);
  else if (sp.status && sp.status in INVOICE_STATUS) query = query.eq("status", sp.status);
  if (sp.q) query = query.ilike("number", `%${sp.q.replace(/[%,()]/g, "")}%`);
  const { data: invoices } = await query;

  return (
    <>
      <PageHeader title="الفواتير" actions={<Link href="/invoices/new" className="btn-primary">+ فاتورة جديدة</Link>} />
      <Flash ok={sp.ok} error={sp.error} />
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={sp.q} placeholder="رقم الفاتورة" className="input max-w-xs" />
        <select name="status" defaultValue={sp.status ?? ""} className="input w-44">
          <option value="">كل الحالات</option>
          <option value="unpaid">غير مدفوعة</option>
          {Object.entries(INVOICE_STATUS).map(([k, v]) => <option key={k} value={k}>{v.ar}</option>)}
        </select>
        <button className="btn-secondary">تصفية</button>
      </form>
      {!invoices?.length ? <EmptyState title="لا توجد فواتير" action={<Link href="/invoices/new" className="btn-primary">أنشئ فاتورة</Link>} /> : (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead><tr><th>الرقم</th><th>العميل</th><th>النوع</th><th>التاريخ</th><th>الاستحقاق</th><th>الحالة</th>{isAdmin && <th>المندوب</th>}<th className="text-end">الإجمالي</th><th className="text-end">المتبقي</th></tr></thead>
            <tbody>
              {invoices.map((i) => {
                const s = INVOICE_STATUS[i.status as InvoiceStatus];
                const customer = i.customer as unknown as { name_ar: string } | null;
                const creator = i.creator as unknown as { full_name: string } | null;
                return (
                  <tr key={i.id} className="hover:bg-slate-50">
                    <td><Link href={`/invoices/${i.id}`} className="num font-medium text-brand-700 hover:underline">{i.number ?? "مسودة"}</Link></td>
                    <td>{customer?.name_ar}</td>
                    <td className="text-xs text-slate-600">{INVOICE_TYPE[i.invoice_type as InvoiceType].ar}</td>
                    <td className="num">{gregorian(i.issue_date)}</td>
                    <td className="num">{gregorian(i.due_date)}</td>
                    <td><Badge tone={s.tone}>{s.ar}</Badge></td>
                    {isAdmin && <td className="text-slate-600">{creator?.full_name}</td>}
                    <td className="text-end"><Money value={i.total} /></td>
                    <td className="text-end">{i.status === "draft" ? "—" : <Money value={i.balance} className={Number(i.balance) > 0 ? "font-semibold" : "text-slate-400"} />}</td>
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
