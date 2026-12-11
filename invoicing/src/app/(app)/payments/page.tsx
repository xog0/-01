import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { EmptyState, Money, PageHeader } from "@/components/ui";
import { PAYMENT_METHOD } from "@/lib/labels";
import { gregorian, todayRiyadh } from "@/lib/format";
import type { PaymentMethod } from "@/lib/types";

export const metadata = { title: "الدفعات" };

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string; method?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireUser();
  const to = sp.to || todayRiyadh();
  const from = sp.from || `${to.slice(0, 7)}-01`;
  let q = supabase.from("payments")
    .select("id,amount,method,paid_on,reference,invoice:invoices(id,number),customer:customers(id,name_ar),creator:profiles(full_name)")
    .gte("paid_on", from).lte("paid_on", to).order("paid_on", { ascending: false }).limit(500);
  if (sp.method && sp.method in PAYMENT_METHOD) q = q.eq("method", sp.method);
  const { data } = await q;
  const total = (data ?? []).reduce((s, p) => s + Number(p.amount), 0);
  const byMethod = (data ?? []).reduce<Record<string, number>>((acc, p) => ({ ...acc, [p.method]: (acc[p.method] ?? 0) + Number(p.amount) }), {});

  return (
    <>
      <PageHeader title="الدفعات" subtitle="تُسجَّل الدفعات من صفحة الفاتورة" />
      <form className="mb-4 flex flex-wrap items-end gap-2">
        <div><label className="label">من</label><input type="date" name="from" defaultValue={from} className="input num" /></div>
        <div><label className="label">إلى</label><input type="date" name="to" defaultValue={to} className="input num" /></div>
        <div><label className="label">الطريقة</label>
          <select name="method" defaultValue={sp.method ?? ""} className="input"><option value="">الكل</option>
            {Object.entries(PAYMENT_METHOD).map(([k, v]) => <option key={k} value={k}>{v.ar}</option>)}</select></div>
        <button className="btn-secondary">عرض</button>
      </form>
      <div className="mb-4 flex flex-wrap gap-3 text-sm">
        <span className="card px-4 py-2">الإجمالي: <b><Money value={total} /></b> ر.س</span>
        {Object.entries(byMethod).map(([m, v]) => <span key={m} className="card px-4 py-2">{PAYMENT_METHOD[m as PaymentMethod].ar}: <Money value={v} /></span>)}
      </div>
      {!data?.length ? <EmptyState title="لا توجد دفعات في هذه الفترة" /> : (
        <div className="card overflow-x-auto"><table className="table">
          <thead><tr><th>التاريخ</th><th>العميل</th><th>الفاتورة</th><th>الطريقة</th><th>المرجع</th><th>سجّلها</th><th className="text-end">المبلغ</th></tr></thead>
          <tbody>{data.map((p) => {
            const inv = p.invoice as unknown as { id: string; number: string };
            const cu = p.customer as unknown as { id: string; name_ar: string };
            return (
              <tr key={p.id}>
                <td className="num">{gregorian(p.paid_on)}</td>
                <td><Link href={`/customers/${cu.id}`} className="hover:underline">{cu.name_ar}</Link></td>
                <td><Link href={`/invoices/${inv.id}`} className="num text-brand-700 hover:underline">{inv.number}</Link></td>
                <td>{PAYMENT_METHOD[p.method as PaymentMethod].ar}</td>
                <td className="num">{p.reference ?? "—"}</td>
                <td className="text-slate-600">{(p.creator as unknown as { full_name: string })?.full_name}</td>
                <td className="text-end"><Money value={p.amount} /></td>
              </tr>);
          })}</tbody>
        </table></div>
      )}
    </>
  );
}
