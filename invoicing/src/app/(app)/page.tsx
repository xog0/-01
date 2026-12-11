import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { Badge, Flash, Money, PageHeader, Stat } from "@/components/ui";
import { INVOICE_STATUS } from "@/lib/labels";
import { gregorian } from "@/lib/format";
import type { InvoiceStatus } from "@/lib/types";
import { periodRange } from "@/lib/reports";

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  const { supabase, profile, isAdmin } = await requireUser();
  const month = periodRange("month");
  const [{ data: unpaid }, { count: openQuotes }, { data: recent }, { data: summary }] = await Promise.all([
    supabase.from("invoices").select("balance,status").in("status", ["issued", "sent", "partially_paid", "overdue"]),
    supabase.from("quotes").select("id", { count: "exact", head: true }).in("status", ["draft", "sent"]),
    supabase.from("invoices").select("id,number,status,total,issue_date,customer:customers(name_ar)").order("created_at", { ascending: false }).limit(8),
    supabase.rpc("report_summary", { p_from: month.from, p_to: month.to }).single(),
  ]);
  const m = (summary ?? {}) as Record<string, number>;
  const outstanding = (unpaid ?? []).reduce((s, i) => s + Number(i.balance), 0);
  const overdue = (unpaid ?? []).filter((i) => i.status === "overdue");

  return (
    <>
      <PageHeader title={`مرحبًا ${profile.full_name}`} subtitle={isAdmin ? "عرض شامل لكل الفريق" : "أرقامك ومستنداتك"}
        actions={<><Link href="/quotes/new" className="btn-secondary">عرض سعر جديد</Link><Link href="/invoices/new" className="btn-primary">فاتورة جديدة</Link></>} />
      <Flash error={sp.error === "forbidden" ? "هذه الصفحة متاحة للمدير فقط" : sp.error} />
      <div className="mb-4 grid gap-4 md:grid-cols-3">
        <Stat label="مبيعات هذا الشهر (قبل الضريبة)" value={<><Money value={m.net_sales_ex_vat} /> <span className="text-sm font-normal">ر.س</span></>} hint={`${m.invoices_count ?? 0} فاتورة`} />
        <Stat label="ضريبة هذا الشهر المستحقة" value={<><Money value={m.net_vat_due} /> <span className="text-sm font-normal">ر.س</span></>} hint={<Link href="/reports" className="text-brand-700 hover:underline">التقارير</Link>} />
        <Stat label="المحصّل هذا الشهر" value={<><Money value={m.collected} /> <span className="text-sm font-normal">ر.س</span></>} tone="green" />
      </div>
      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <Stat label="المبالغ المستحقة" value={<><Money value={outstanding} /> <span className="text-sm font-normal">ر.س</span></>} hint={`${unpaid?.length ?? 0} فاتورة غير مدفوعة`} />
        <Stat label="فواتير متأخرة" value={overdue.length} tone={overdue.length ? "red" : undefined} hint={<Link href="/invoices?status=overdue" className="text-brand-700 hover:underline">عرض</Link>} />
        <Stat label="عروض أسعار مفتوحة" value={openQuotes ?? 0} hint={<Link href="/quotes" className="text-brand-700 hover:underline">عرض</Link>} />
      </div>
      <section className="card overflow-hidden">
        <h2 className="border-b p-4 font-semibold">أحدث الفواتير</h2>
        <table className="table"><tbody>
          {(recent ?? []).map((i) => (
            <tr key={i.id}>
              <td><Link href={`/invoices/${i.id}`} className="num text-brand-700 hover:underline">{i.number ?? "مسودة"}</Link></td>
              <td>{(i.customer as unknown as { name_ar: string })?.name_ar}</td>
              <td className="num">{gregorian(i.issue_date)}</td>
              <td><Badge tone={INVOICE_STATUS[i.status as InvoiceStatus].tone}>{INVOICE_STATUS[i.status as InvoiceStatus].ar}</Badge></td>
              <td className="text-end"><Money value={i.total} /></td>
            </tr>
          ))}
          {!recent?.length && <tr><td className="p-6 text-center text-slate-500">لا توجد فواتير بعد</td></tr>}
        </tbody></table>
      </section>
    </>
  );
}
