import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { Badge, Money, PageHeader, Stat } from "@/components/ui";
import { gregorian } from "@/lib/format";
import { INVOICE_STATUS } from "@/lib/labels";
import { PERIODS, periodRange } from "@/lib/reports";
import type { InvoiceStatus } from "@/lib/types";

export const metadata = { title: "التقارير" };

const SAR = <span className="text-sm font-normal text-slate-500"> ر.س</span>;
const MONTHS = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { month: "short", year: "numeric", timeZone: "UTC" });

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ period?: string; from?: string; to?: string }> }) {
  const sp = await searchParams;
  const { supabase, isAdmin } = await requireUser();
  const r = periodRange(sp.period, sp.from, sp.to);
  const args = { p_from: r.from, p_to: r.to };
  const yearStart = `${Number(r.to.slice(0, 4)) - 1}${r.to.slice(4, 7)}-01`;

  const [summary, months, customers, products, reps, open] = await Promise.all([
    supabase.rpc("report_summary", args).single(),
    supabase.rpc("report_sales_by_month", { p_from: yearStart, p_to: r.to }),
    supabase.rpc("report_top_customers", { ...args, p_limit: 10 }),
    supabase.rpc("report_top_products", { ...args, p_limit: 10 }),
    supabase.rpc("report_by_rep", args),
    supabase.from("invoices").select("id,number,status,due_date,balance,customer:customers(name_ar)")
      .in("status", ["issued", "sent", "partially_paid", "overdue"]).order("due_date").limit(50),
  ]);
  const s = (summary.data ?? {}) as Record<string, number>;
  const monthRows = (months.data ?? []) as { month: string; net_sales: number; vat: number; total: number; invoices: number }[];
  const maxMonth = Math.max(1, ...monthRows.map((m) => Number(m.net_sales)));
  const err = summary.error || months.error || customers.error || products.error || reps.error;

  return (
    <>
      <PageHeader title="التقارير" subtitle={<span className="num">{gregorian(r.from)} — {gregorian(r.to)}</span>} />

      <form className="card mb-6 flex flex-wrap items-end gap-3 p-4">
        <div><label className="label">الفترة</label>
          <select name="period" defaultValue={r.period} className="input">
            {Object.entries(PERIODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select></div>
        <div><label className="label">من (للمخصص)</label><input type="date" name="from" defaultValue={r.from} className="input num" /></div>
        <div><label className="label">إلى</label><input type="date" name="to" defaultValue={r.to} className="input num" /></div>
        <button className="btn-primary">عرض</button>
      </form>
      {err && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">تعذّر تحميل بعض التقارير.</p>}

      <div className="mb-6 grid gap-4 md:grid-cols-4">
        <Stat label="صافي المبيعات (قبل الضريبة)" value={<><Money value={s.net_sales_ex_vat} />{SAR}</>} hint={`${s.invoices_count ?? 0} فاتورة · بعد خصم الإشعارات الدائنة`} />
        <Stat label="ضريبة القيمة المضافة المستحقة" value={<><Money value={s.net_vat_due} />{SAR}</>} hint={<>مخرجات <Money value={s.output_vat} /> − إشعارات <Money value={s.credit_vat} /></>} />
        <Stat label="المحصَّل في الفترة" value={<><Money value={s.collected} />{SAR}</>} />
        <Stat label="غير المدفوع (الآن)" value={<><Money value={s.outstanding} />{SAR}</>} tone={Number(s.overdue_count) ? "red" : undefined}
          hint={<>منها متأخر <Money value={s.overdue_amount} /> ({s.overdue_count ?? 0} فاتورة)</>} />
      </div>

      <section className="card mb-6 p-5">
        <h2 className="mb-4 font-semibold">المبيعات الشهرية (آخر 12 شهرًا، قبل الضريبة)</h2>
        {!monthRows.length ? <p className="text-sm text-slate-500">لا توجد بيانات.</p> : (
          <div className="flex h-48 items-end gap-2">
            {monthRows.map((m) => (
              <div key={m.month} className="flex flex-1 flex-col items-center gap-1" title={`${MONTHS.format(new Date(m.month))}: ${m.invoices} فاتورة`}>
                <span className="num text-[10px] text-slate-500"><Money value={m.net_sales} /></span>
                <div className="w-full rounded-t bg-brand-600" style={{ height: `${Math.max(2, (Number(m.net_sales) / maxMonth) * 140)}px` }} />
                <span className="num text-[10px] text-slate-500">{MONTHS.format(new Date(m.month))}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <section className="card overflow-hidden">
          <h2 className="border-b p-4 font-semibold">أعلى العملاء</h2>
          <table className="table">
            <thead><tr><th>العميل</th><th>فواتير</th><th className="text-end">المبيعات</th><th className="text-end">المستحق</th></tr></thead>
            <tbody>{(customers.data ?? []).map((c: { customer_id: string; name_ar: string; invoices: number; net_sales: number; outstanding: number }) => (
              <tr key={c.customer_id}><td><Link href={`/customers/${c.customer_id}`} className="text-brand-700 hover:underline">{c.name_ar}</Link></td>
                <td className="num">{c.invoices}</td><td className="text-end"><Money value={c.net_sales} /></td><td className="text-end"><Money value={c.outstanding} /></td></tr>
            ))}{!customers.data?.length && <tr><td colSpan={4} className="text-center text-slate-500">لا توجد بيانات</td></tr>}</tbody>
          </table>
        </section>
        <section className="card overflow-hidden">
          <h2 className="border-b p-4 font-semibold">أعلى المنتجات</h2>
          <table className="table">
            <thead><tr><th>المنتج</th><th>الكمية</th><th className="text-end">المبيعات</th></tr></thead>
            <tbody>{(products.data ?? []).map((p: { product_id: string | null; name_ar: string; quantity: number; net_sales: number }) => (
              <tr key={p.product_id ?? p.name_ar}><td>{p.name_ar}</td><td className="num">{Number(p.quantity)}</td><td className="text-end"><Money value={p.net_sales} /></td></tr>
            ))}{!products.data?.length && <tr><td colSpan={3} className="text-center text-slate-500">لا توجد بيانات</td></tr>}</tbody>
          </table>
        </section>
      </div>

      <section className="card mb-6 overflow-x-auto">
        <h2 className="border-b p-4 font-semibold">{isAdmin ? "أداء المندوبين" : "أدائي"}</h2>
        <table className="table">
          <thead><tr><th>المندوب</th><th>فواتير</th><th className="text-end">المبيعات</th><th className="text-end">المحصّل</th><th className="text-end">المستحق</th><th>عروض</th><th>نسبة الفوز</th></tr></thead>
          <tbody>{(reps.data ?? []).map((p: { user_id: string; full_name: string; invoices: number; net_sales: number; collected: number; outstanding: number; quotes: number; quotes_won: number }) => (
            <tr key={p.user_id}><td>{p.full_name}</td><td className="num">{p.invoices}</td>
              <td className="text-end"><Money value={p.net_sales} /></td><td className="text-end"><Money value={p.collected} /></td><td className="text-end"><Money value={p.outstanding} /></td>
              <td className="num">{p.quotes}</td><td className="num">{p.quotes ? Math.round((p.quotes_won / p.quotes) * 100) : 0}%</td></tr>
          ))}</tbody>
        </table>
      </section>

      <section className="card overflow-x-auto">
        <h2 className="border-b p-4 font-semibold">الفواتير غير المدفوعة</h2>
        <table className="table">
          <thead><tr><th>الرقم</th><th>العميل</th><th>الاستحقاق</th><th>الحالة</th><th className="text-end">الرصيد</th></tr></thead>
          <tbody>{(open.data ?? []).map((i) => (
            <tr key={i.id}><td><Link href={`/invoices/${i.id}`} className="num text-brand-700 hover:underline">{i.number}</Link></td>
              <td>{(i.customer as unknown as { name_ar: string })?.name_ar}</td><td className="num">{gregorian(i.due_date)}</td>
              <td><Badge tone={INVOICE_STATUS[i.status as InvoiceStatus].tone}>{INVOICE_STATUS[i.status as InvoiceStatus].ar}</Badge></td>
              <td className="text-end"><Money value={i.balance} /></td></tr>
          ))}{!open.data?.length && <tr><td colSpan={5} className="text-center text-slate-500">لا توجد فواتير مستحقة 🎉</td></tr>}</tbody>
        </table>
      </section>
    </>
  );
}
