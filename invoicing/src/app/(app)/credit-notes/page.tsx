import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { EmptyState, Flash, Money, PageHeader } from "@/components/ui";
import { gregorian } from "@/lib/format";

export const metadata = { title: "الإشعارات الدائنة" };

export default async function CreditNotesPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireUser();
  const { data } = await supabase.from("credit_notes")
    .select("id,number,issue_date,total,reason,customer:customers(name_ar),invoice:invoices(id,number)")
    .order("created_at", { ascending: false }).limit(300);
  return (
    <>
      <PageHeader title="الإشعارات الدائنة" subtitle="تُصدر من صفحة الفاتورة لإلغائها أو لتسجيل المرتجعات" />
      <Flash ok={sp.ok} error={sp.error} />
      {!data?.length ? <EmptyState title="لا توجد إشعارات دائنة" /> : (
        <div className="card overflow-x-auto"><table className="table">
          <thead><tr><th>الرقم</th><th>الفاتورة</th><th>العميل</th><th>التاريخ</th><th>السبب</th><th className="text-end">المبلغ</th></tr></thead>
          <tbody>{data.map((c) => {
            const inv = c.invoice as unknown as { id: string; number: string };
            return (
              <tr key={c.id}>
                <td><Link href={`/credit-notes/${c.id}`} className="num font-medium text-brand-700 hover:underline">{c.number}</Link></td>
                <td><Link href={`/invoices/${inv.id}`} className="num hover:underline">{inv.number}</Link></td>
                <td>{(c.customer as unknown as { name_ar: string }).name_ar}</td>
                <td className="num">{gregorian(c.issue_date)}</td>
                <td className="max-w-xs truncate">{c.reason}</td>
                <td className="text-end"><Money value={c.total} /></td>
              </tr>);
          })}</tbody>
        </table></div>
      )}
    </>
  );
}
