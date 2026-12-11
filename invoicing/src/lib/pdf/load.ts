import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CompanySettings, CreditNote, Customer, DocItem, DocKind, Invoice, Quote } from "@/lib/types";
import type { DocumentData } from "./template";

const TABLE: Record<DocKind, { table: string; items: string }> = {
  quote: { table: "quotes", items: "quote_items" },
  invoice: { table: "invoices", items: "invoice_items" },
  credit_note: { table: "credit_notes", items: "credit_note_items" },
};

export const isDocKind = (k: string): k is DocKind => k in TABLE;

export async function logoDataUrl(supabase: SupabaseClient, path: string | null | undefined) {
  if (!path) return null;
  const { data } = await supabase.storage.from("logos").download(path);
  if (!data) return null;
  const buf = Buffer.from(await data.arrayBuffer());
  return `data:${data.type || "image/png"};base64,${buf.toString("base64")}`;
}

type AnyDoc = (Quote | Invoice | CreditNote) & { items: DocItem[]; customer: Customer; invoice?: { number: string } };

/**
 * يحمّل المستند وكل ما يلزم لعرضه. الصلاحية تُحدَّد بالعميل المُمرَّر:
 * عميل المستخدم (RLS) في الصفحات الداخلية، وعميل الخدمة في الروابط العامة بعد مطابقة الرمز.
 */
export async function loadDocument(
  supabase: SupabaseClient, kind: DocKind, by: { id: string } | { token: string },
): Promise<{ data: DocumentData; raw: AnyDoc } | null> {
  const { table, items } = TABLE[kind];
  const select = `*, items:${items}(*), customer:customers(*)${kind === "credit_note" ? ", invoice:invoices(number)" : ""}`;
  let q = supabase.from(table).select(select).order("position", { referencedTable: items });
  q = "id" in by ? q.eq("id", by.id) : q.eq("public_token", by.token);
  const { data: doc } = await q.maybeSingle<AnyDoc>();
  if (!doc) return null;

  const { data: settings } = await supabase.from("company_settings").select("*").single<CompanySettings>();
  const snapSeller = "seller_snapshot" in doc ? doc.seller_snapshot : null;
  const snapBuyer = "buyer_snapshot" in doc ? doc.buyer_snapshot : null;
  const seller = (snapSeller ?? settings ?? {}) as Partial<CompanySettings>;
  const buyer = (snapBuyer ?? doc.customer) as Partial<Customer>;
  const isDraft = kind === "invoice" ? (doc as Invoice).status === "draft" : false;

  const num = (v: unknown) => Number(v ?? 0);
  const data: DocumentData = {
    kind,
    number: doc.number,
    status: "status" in doc ? doc.status : "issued",
    invoiceType: kind === "invoice" ? (doc as Invoice).invoice_type : undefined,
    issueDate: doc.issue_date,
    issuedAt: "issued_at" in doc ? doc.issued_at : null,
    endDate: kind === "quote" ? (doc as Quote).valid_until : kind === "invoice" ? (doc as Invoice).due_date : null,
    seller: { ...seller, iban: seller.iban ?? settings?.iban, bank_name: seller.bank_name ?? settings?.bank_name, account_holder: seller.account_holder ?? settings?.account_holder },
    buyer,
    items: doc.items.map((i) => ({ ...i, quantity: num(i.quantity), unit_price: num(i.unit_price), discount_percent: num(i.discount_percent),
      vat_rate: num(i.vat_rate), discount_amount: num(i.discount_amount), net_amount: num(i.net_amount), vat_amount: num(i.vat_amount), line_total: num(i.line_total) })),
    totals: { subtotal: num(doc.subtotal), discount_total: num(doc.discount_total), taxable_amount: num(doc.taxable_amount), vat_total: num(doc.vat_total), total: num(doc.total) },
    amountPaid: kind === "invoice" ? num((doc as Invoice).amount_paid) : undefined,
    balance: kind === "invoice" ? num((doc as Invoice).balance) : undefined,
    notes: doc.notes ?? null,
    terms: doc.terms ?? null,
    qrPayload: "qr_payload" in doc ? doc.qr_payload : null,
    logoDataUrl: await logoDataUrl(supabase, settings?.logo_path),
    reference: kind === "credit_note" ? { number: doc.invoice?.number ?? "", reason: (doc as CreditNote).reason } : null,
    isDraft,
  };
  return { data, raw: doc };
}

export function pdfFileName(kind: DocKind, number: string | null) {
  return `${number ?? `DRAFT-${kind}`}.pdf`;
}
