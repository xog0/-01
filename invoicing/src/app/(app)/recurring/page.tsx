import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { Badge, EmptyState, Flash, Money, PageHeader } from "@/components/ui";
import { FREQUENCY } from "@/lib/labels";
import { calcTotals } from "@/lib/calc";
import { gregorian } from "@/lib/format";
import type { DocItem, Frequency } from "@/lib/types";

export const metadata = { title: "الفواتير المتكررة" };

export default async function RecurringPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireUser();
  const { data } = await supabase.from("recurring_invoices")
    .select("id,title,frequency,next_run_date,end_date,auto_send,is_active,runs_count,items,customer:customers(name_ar)")
    .order("is_active", { ascending: false }).order("next_run_date");
  return (
    <>
      <PageHeader title="الفواتير المتكررة" subtitle="تُنشأ تلقائيًا كل صباح (6:00 بتوقيت الرياض) في موعدها"
        actions={<Link href="/recurring/new" className="btn-primary">+ قالب جديد</Link>} />
      <Flash ok={sp.ok} error={sp.error} />
      {!data?.length ? <EmptyState title="لا توجد فواتير متكررة" action={<Link href="/recurring/new" className="btn-primary">أنشئ قالبًا</Link>} /> : (
        <div className="card overflow-x-auto"><table className="table">
          <thead><tr><th>القالب</th><th>العميل</th><th>التكرار</th><th>الفاتورة التالية</th><th>الوضع</th><th>صدر منها</th><th className="text-end">القيمة</th></tr></thead>
          <tbody>{data.map((r) => (
            <tr key={r.id} className={r.is_active ? "" : "opacity-50"}>
              <td><Link href={`/recurring/${r.id}`} className="font-medium text-brand-700 hover:underline">{r.title}</Link></td>
              <td>{(r.customer as unknown as { name_ar: string }).name_ar}</td>
              <td>{FREQUENCY[r.frequency as Frequency]}</td>
              <td className="num">{r.is_active ? gregorian(r.next_run_date) : "—"}</td>
              <td>{!r.is_active ? <Badge>موقوف</Badge> : r.auto_send ? <Badge tone="green">إصدار وإرسال</Badge> : <Badge tone="blue">مسودة</Badge>}</td>
              <td className="num">{r.runs_count}</td>
              <td className="text-end"><Money value={calcTotals(r.items as DocItem[]).total} /></td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
    </>
  );
}
