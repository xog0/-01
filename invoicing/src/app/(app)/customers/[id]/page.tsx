import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { Badge, Flash, Money, PageHeader } from "@/components/ui";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { CUSTOMER_TYPE, INVOICE_STATUS, QUOTE_STATUS } from "@/lib/labels";
import { gregorian } from "@/lib/format";
import type { Customer, Invoice, Quote } from "@/lib/types";
import { CustomerForm } from "../customer-form";
import { deleteCustomer } from "../actions";

export default async function CustomerPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string; edit?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, isAdmin, user } = await requireUser();
  const { data: customer } = await supabase.from("customers").select("*").eq("id", id).maybeSingle<Customer>();
  if (!customer) notFound();

  const [{ data: invoices }, { data: quotes }] = await Promise.all([
    supabase.from("invoices").select("id,number,status,issue_date,due_date,total,balance").eq("customer_id", id)
      .order("created_at", { ascending: false }).limit(50).returns<Invoice[]>(),
    supabase.from("quotes").select("id,number,status,issue_date,total").eq("customer_id", id)
      .order("created_at", { ascending: false }).limit(50).returns<Quote[]>(),
  ]);
  const outstanding = (invoices ?? []).filter((i) => i.status !== "draft" && i.status !== "cancelled")
    .reduce((s, i) => s + Number(i.balance), 0);
  const canEdit = isAdmin || customer.created_by === user.id;

  return (
    <>
      <PageHeader
        back="/customers"
        title={customer.name_ar}
        subtitle={<span className="flex gap-2"><Badge tone="blue">{CUSTOMER_TYPE[customer.type]}</Badge>{customer.vat_number && <span className="num">ر.ض {customer.vat_number}</span>}</span>}
        actions={<>
          <Link href={`/customers/${id}/statement`} className="btn-secondary">كشف حساب</Link>
          <Link href={`/quotes/new?customer=${id}`} className="btn-secondary">عرض سعر جديد</Link>
          <Link href={`/invoices/new?customer=${id}`} className="btn-primary">فاتورة جديدة</Link>
        </>}
      />
      <Flash ok={sp.ok} error={sp.error} />

      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <div className="card p-4"><div className="text-sm text-slate-500">الرصيد المستحق</div><div className="mt-1 text-2xl font-bold"><Money value={outstanding} /> <span className="text-sm font-normal">ر.س</span></div></div>
        <div className="card p-4 text-sm"><div className="text-slate-500">الجوال / البريد</div><div className="num mt-1">{customer.phone ?? "—"}</div><div dir="ltr" className="text-end">{customer.email ?? "—"}</div></div>
        <div className="card p-4 text-sm"><div className="text-slate-500">العنوان</div><div className="mt-1">{[customer.address_ar, customer.city].filter(Boolean).join("، ") || "—"}</div></div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card overflow-hidden">
          <h2 className="border-b p-4 font-semibold">الفواتير</h2>
          <table className="table"><tbody>
            {(invoices ?? []).map((i) => (
              <tr key={i.id}><td><Link className="text-brand-700 hover:underline num" href={`/invoices/${i.id}`}>{i.number ?? "مسودة"}</Link></td>
                <td className="num">{gregorian(i.issue_date)}</td>
                <td><Badge tone={INVOICE_STATUS[i.status].tone}>{INVOICE_STATUS[i.status].ar}</Badge></td>
                <td className="text-end"><Money value={i.total} /></td></tr>
            ))}
            {!invoices?.length && <tr><td className="text-slate-500">لا توجد فواتير</td></tr>}
          </tbody></table>
        </section>
        <section className="card overflow-hidden">
          <h2 className="border-b p-4 font-semibold">عروض الأسعار</h2>
          <table className="table"><tbody>
            {(quotes ?? []).map((q) => (
              <tr key={q.id}><td><Link className="text-brand-700 hover:underline num" href={`/quotes/${q.id}`}>{q.number}</Link></td>
                <td className="num">{gregorian(q.issue_date)}</td>
                <td><Badge tone={QUOTE_STATUS[q.status].tone}>{QUOTE_STATUS[q.status].ar}</Badge></td>
                <td className="text-end"><Money value={q.total} /></td></tr>
            ))}
            {!quotes?.length && <tr><td className="text-slate-500">لا توجد عروض</td></tr>}
          </tbody></table>
        </section>
      </div>

      {canEdit && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold">تعديل بيانات العميل</h2>
          <CustomerForm customer={customer} />
          {isAdmin && (
            <form action={deleteCustomer} className="mt-4">
              <input type="hidden" name="id" value={customer.id} />
              <ConfirmSubmit className="btn-danger btn-sm" message="حذف العميل نهائيًا؟ لا يمكن حذف عميل له مستندات.">حذف العميل</ConfirmSubmit>
            </form>
          )}
        </section>
      )}
    </>
  );
}
