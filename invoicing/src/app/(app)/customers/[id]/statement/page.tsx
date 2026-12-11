import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { Money, PageHeader } from "@/components/ui";
import { PAYMENT_METHOD } from "@/lib/labels";
import { gregorian } from "@/lib/format";
import { loadStatement, statementRange } from "@/lib/statement";

export const metadata = { title: "كشف حساب" };

const TYPE = { opening: "رصيد افتتاحي", invoice: "فاتورة", payment: "دفعة", credit_note: "إشعار دائن" } as const;
const LINK = { invoice: "/invoices", credit_note: "/credit-notes" } as const;

export default async function StatementPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string; to?: string }> }) {
  const { id } = await params;
  const { from, to } = statementRange(await searchParams);
  const { supabase, isAdmin } = await requireUser();
  const st = await loadStatement(supabase, id, from, to);
  if (!st) notFound();
  const closing = st.lines.length ? Number(st.lines[st.lines.length - 1].balance) : 0;

  return (
    <>
      <PageHeader back={`/customers/${id}`} title={<>كشف حساب: {st.customer.name_ar}</>}
        subtitle={isAdmin ? "يشمل كل مستندات العميل" : "يشمل المستندات التي أنشأتها لهذا العميل"}
        actions={<a href={`/api/statements/${id}/pdf?from=${from}&to=${to}`} className="btn-primary">تصدير PDF</a>} />
      <form className="mb-4 flex flex-wrap items-end gap-2">
        <div><label className="label">من</label><input type="date" name="from" defaultValue={from} className="input num" /></div>
        <div><label className="label">إلى</label><input type="date" name="to" defaultValue={to} className="input num" /></div>
        <button className="btn-secondary">عرض</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>التاريخ</th><th>البيان</th><th>المرجع</th><th className="text-end">مدين</th><th className="text-end">دائن</th><th className="text-end">الرصيد</th></tr></thead>
          <tbody>
            {st.lines.map((l, i) => (
              <tr key={i} className={l.doc_type === "opening" ? "bg-slate-50 font-medium" : ""}>
                <td className="num">{gregorian(l.entry_date)}</td>
                <td>{TYPE[l.doc_type]}{l.method ? ` — ${PAYMENT_METHOD[l.method].ar}` : ""}{l.description && <div className="text-xs text-slate-500">{l.description}</div>}</td>
                <td className="num">{l.doc_type in LINK && l.doc_id
                  ? <Link className="text-brand-700 hover:underline" href={`${LINK[l.doc_type as keyof typeof LINK]}/${l.doc_id}`}>{l.doc_number}</Link>
                  : l.doc_number}</td>
                <td className="text-end">{Number(l.debit) ? <Money value={l.debit} /> : ""}</td>
                <td className="text-end">{Number(l.credit) ? <Money value={l.credit} /> : ""}</td>
                <td className="text-end font-semibold"><Money value={l.balance} /></td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr><td colSpan={5} className="font-bold">الرصيد الختامي</td><td className="text-end text-lg font-bold"><Money value={closing} /></td></tr></tfoot>
        </table>
      </div>
    </>
  );
}
