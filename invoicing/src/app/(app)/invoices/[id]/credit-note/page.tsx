import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import type { Invoice } from "@/lib/types";
import { CreditNoteForm, type CreditableItem } from "./credit-note-form";

export const metadata = { title: "إشعار دائن" };

export default async function CreditNotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const { data: inv } = await supabase.from("invoices").select("id,number,status,total,amount_credited").eq("id", id).maybeSingle<Invoice>();
  if (!inv) notFound();
  if (inv.status === "draft" || inv.status === "cancelled") redirect(`/invoices/${id}`);
  const { data } = await supabase.rpc("invoice_creditable_items", { p_invoice: id });
  const items = (data ?? []) as CreditableItem[];
  return (
    <>
      <PageHeader back={`/invoices/${id}`} title={<>إشعار دائن للفاتورة <span className="num">{inv.number}</span></>}
        subtitle="يُستخدم الإشعار الدائن لإلغاء الفاتورة كليًا أو لتسجيل مرتجع جزئي. يصدر فورًا برقم متسلسل ولا يُعدَّل." />
      <CreditNoteForm invoiceId={id} items={items} />
    </>
  );
}
