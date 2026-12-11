import "server-only";
import QRCode from "qrcode";
import { amountInArabicWords, amountInEnglishWords } from "@/lib/tafqeet";
import { gregorian, hijri, money, qty, dateTime } from "@/lib/format";
import { INVOICE_TYPE, PAYMENT_METHOD, unitLabel } from "@/lib/labels";
import type { CompanySettings, Customer, DocItem, DocKind, InvoiceType, PaymentMethod } from "@/lib/types";
import { fontFaceCss } from "./fonts";

/** هروب HTML — كل القيم القادمة من المستخدم تمر من هنا */
export function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

const nl2br = (v: unknown) => esc(v).replace(/\n/g, "<br>");

export interface DocumentData {
  kind: DocKind;
  number: string | null;
  status: string;
  invoiceType?: InvoiceType;
  issueDate: string;
  issuedAt?: string | null;
  endDate?: string | null; // valid_until / due_date
  seller: Partial<CompanySettings>;
  buyer: Partial<Customer>;
  items: DocItem[];
  totals: { subtotal: number; discount_total: number; taxable_amount: number; vat_total: number; total: number };
  amountPaid?: number;
  balance?: number;
  notes?: string | null;
  terms?: string | null;
  qrPayload?: string | null;
  logoDataUrl?: string | null;
  reference?: { number: string; reason: string } | null; // للإشعار الدائن
  isDraft: boolean;
}

function title(d: DocumentData): { ar: string; en: string } {
  if (d.kind === "quote") return { ar: "عرض سعر", en: "Quotation" };
  if (d.kind === "credit_note") return { ar: "إشعار دائن", en: "Credit Note" };
  return INVOICE_TYPE[d.invoiceType ?? "standard"];
}

const BASE_CSS = `
@page { size: A4; margin: 12mm 11mm 14mm; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body { font-family: 'Plex Arabic', 'IBM Plex Sans Arabic', sans-serif; font-size: 10.5px; color: #1e293b; line-height: 1.55; direction: rtl; }
.sheet { position: relative; }
.screen .sheet { max-width: 794px; margin: 0 auto; padding: 32px 36px; background: #fff; }
.ltr { direction: ltr; unicode-bidi: isolate; }
.num { direction: ltr; unicode-bidi: isolate; font-variant-numeric: tabular-nums; }
.muted { color: #64748b; }
.en { direction: ltr; text-align: left; color: #475569; font-size: 9.5px; }
.top { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; padding-bottom: 12px; border-bottom: 2px solid #187257; }
.seller h1 { margin: 0; font-size: 17px; color: #135a45; }
.seller .en-name { font-size: 12px; font-weight: 600; color: #334155; direction: ltr; text-align: right; }
.seller .meta { margin-top: 4px; font-size: 9.5px; color: #475569; }
.logo { max-height: 70px; max-width: 170px; object-fit: contain; }
.title { margin: 14px 0 10px; display: flex; justify-content: space-between; align-items: center; }
.title .t { font-size: 19px; font-weight: 700; color: #0f172a; }
.title .t span { font-size: 13px; color: #64748b; font-weight: 600; margin-right: 10px; }
table.items td.desc .en { text-align: right; }
.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.box { border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px; }
.box h3 { margin: 0 0 4px; font-size: 10px; color: #187257; display: flex; justify-content: space-between; }
.kv { display: grid; grid-template-columns: auto 1fr auto; gap: 2px 8px; font-size: 9.8px; }
.kv .v { font-weight: 600; }
.kv .en { text-align: left; }
table.items { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 9.6px; }
table.items th { background: #187257; color: #fff; font-weight: 600; padding: 5px 4px; text-align: center; vertical-align: middle; line-height: 1.25; }
table.items th small { display: block; font-weight: 400; font-size: 8px; opacity: .9; }
table.items td { padding: 5px 4px; border-bottom: 1px solid #e2e8f0; text-align: center; vertical-align: top; }
table.items td.desc { text-align: right; }
table.items tr:nth-child(even) td { background: #f8fafc; }
table.items tr { page-break-inside: avoid; }
.bottom { display: grid; grid-template-columns: 1fr 260px; gap: 14px; margin-top: 12px; page-break-inside: avoid; }
.totals { border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
.totals .r { display: flex; justify-content: space-between; padding: 4px 10px; border-bottom: 1px solid #f1f5f9; }
.totals .r small { color: #64748b; font-size: 8.5px; display: block; }
.totals .grand { background: #135a45; color: #fff; font-weight: 700; font-size: 12px; }
.totals .grand small { color: #d5ece4; }
.words { margin-top: 8px; padding: 6px 10px; background: #eef7f4; border-radius: 6px; font-size: 9.6px; }
.qr { text-align: center; }
.qr img { width: 118px; height: 118px; }
.section { margin-top: 10px; font-size: 9.6px; page-break-inside: avoid; }
.section h4 { margin: 0 0 3px; font-size: 10px; color: #187257; }
.footer { margin-top: 16px; padding-top: 6px; border-top: 1px solid #e2e8f0; font-size: 8.5px; color: #94a3b8; display: flex; justify-content: space-between; }
.watermark { position: fixed; top: 38%; left: 0; right: 0; text-align: center; font-size: 90px; font-weight: 700; color: rgba(220, 38, 38, .09); transform: rotate(-22deg); pointer-events: none; }
.ref { margin-top: 8px; padding: 6px 10px; border-inline-start: 3px solid #dc2626; background: #fef2f2; font-size: 9.8px; }
.bar { position: sticky; top: 0; z-index: 5; display: flex; gap: 8px; justify-content: center; align-items: center; padding: 10px; background: #135a45; color: #fff; font-family: inherit; font-size: 13px; }
.bar a { background: #fff; color: #135a45; padding: 6px 14px; border-radius: 6px; text-decoration: none; font-weight: 600; }
.screen { background: #e2e8f0; padding-bottom: 24px; }
@media (max-width: 640px) { .screen .sheet { padding: 16px; } .grid, .bottom { grid-template-columns: 1fr; } }
`;

export interface RenderOptions {
  mode: "pdf" | "screen";
  topBar?: string; // HTML موثوق (روابط التحميل في الصفحة العامة)
}

function sellerBlock(s: Partial<CompanySettings>, logo?: string | null) {
  const addrAr = [s.address_ar, s.city_ar, s.postal_code].filter(Boolean).join("، ");
  const addrEn = [s.address_en, s.city_en, s.postal_code].filter(Boolean).join(", ");
  return `
  <div class="top">
    <div class="seller">
      <h1>${esc(s.name_ar)}</h1>
      ${s.name_en ? `<div class="en-name">${esc(s.name_en)}</div>` : ""}
      <div class="meta">
        الرقم الضريبي / VAT No: <b class="num">${esc(s.vat_number)}</b>
        ${s.cr_number ? ` &nbsp;·&nbsp; السجل التجاري / CR: <b class="num">${esc(s.cr_number)}</b>` : ""}
        ${addrAr ? `<br>${esc(addrAr)}` : ""}${addrEn ? `<br><span class="ltr">${esc(addrEn)}</span>` : ""}
        ${s.phone || s.email ? `<br><span class="num">${esc([s.phone, s.email, s.website].filter(Boolean).join("  ·  "))}</span>` : ""}
      </div>
    </div>
    ${logo ? `<img class="logo" src="${esc(logo)}" alt="">` : ""}
  </div>`;
}

function kv(ar: string, en: string, value: string) {
  return `<div class="muted">${ar}</div><div class="v">${value}</div><div class="en">${en}</div>`;
}

function dateBoth(date: string) {
  return `<span class="num">${esc(gregorian(date))}</span> م &nbsp;|&nbsp; ${esc(hijri(date))}`;
}

export async function renderDocumentHtml(d: DocumentData, opts: RenderOptions): Promise<string> {
  const t = title(d);
  const s = d.seller;
  const b = d.buyer;
  const fonts = await fontFaceCss();
  const qr = d.qrPayload && !d.isDraft
    ? await QRCode.toDataURL(d.qrPayload, { errorCorrectionLevel: "M", margin: 1, width: 260 })
    : null;

  const endLabel = d.kind === "quote"
    ? kv("صالح حتى", "Valid until", dateBoth(d.endDate!))
    : d.kind === "invoice" ? kv("تاريخ الاستحقاق", "Due date", dateBoth(d.endDate!)) : "";

  const isCompany = b.type === "company";
  const showDiscount = d.items.some((i) => Number(i.discount_percent) > 0);

  const rows = d.items.map((it, idx) => `
    <tr>
      <td class="num">${idx + 1}</td>
      <td class="desc">${esc(it.description_ar)}${it.description_en ? `<div class="en">${esc(it.description_en)}</div>` : ""}</td>
      <td class="num">${esc(qty(it.quantity))}</td>
      <td>${esc(unitLabel(it.unit))}<div class="en" style="text-align:center">${esc(unitLabel(it.unit, "en"))}</div></td>
      <td class="num">${money(it.unit_price)}</td>
      ${showDiscount ? `<td class="num">${Number(it.discount_percent) ? `${esc(qty(it.discount_percent))}%<div class="en" style="text-align:center">${money(it.discount_amount)}</div>` : "—"}</td>` : ""}
      <td class="num">${money(it.net_amount)}</td>
      <td class="num">${esc(qty(it.vat_rate))}%<div class="en" style="text-align:center">${money(it.vat_amount)}</div></td>
      <td class="num"><b>${money(it.line_total)}</b></td>
    </tr>`).join("");

  const bank = s.iban ? `
    <div class="section box">
      <h4>بيانات الحساب البنكي <span class="en" style="float:left">Bank details</span></h4>
      ${s.bank_name ? `البنك / Bank: <b>${esc(s.bank_name)}</b><br>` : ""}
      ${s.account_holder ? `اسم الحساب / Account name: <b>${esc(s.account_holder)}</b><br>` : ""}
      الآيبان / IBAN: <b class="num">${esc(s.iban.replace(/(.{4})/g, "$1 ").trim())}</b>
    </div>` : "";

  const paid = d.kind === "invoice" && !d.isDraft && (d.amountPaid ?? 0) > 0 ? `
      <div class="r"><span>المدفوع <small>Paid</small></span><span class="num">${money(d.amountPaid)}</span></div>
      <div class="r"><span>المتبقي <small>Balance due</small></span><span class="num"><b>${money(d.balance)}</b></span></div>` : "";

  const body = `
  <div class="sheet">
    ${d.isDraft ? `<div class="watermark">مسودة · DRAFT</div>` : ""}
    ${sellerBlock(s, d.logoDataUrl)}
    <div class="title">
      <div class="t">${esc(t.ar)}<span class="ltr">${esc(t.en)}</span></div>
      <div class="num" style="font-size:14px;font-weight:700">${esc(d.number ?? "DRAFT")}</div>
    </div>
    <div class="grid">
      <div class="box">
        <h3><span>بيانات المستند</span><span class="ltr">Document details</span></h3>
        <div class="kv">
          ${kv("الرقم", "No.", `<span class="num">${esc(d.number ?? "—")}</span>`)}
          ${kv("تاريخ الإصدار", "Issue date", dateBoth(d.issueDate))}
          ${d.issuedAt && d.kind !== "quote" ? kv("وقت الإصدار", "Issue time", `<span class="num">${esc(dateTime(d.issuedAt))}</span>`) : ""}
          ${endLabel}
        </div>
      </div>
      <div class="box">
        <h3><span>${d.kind === "quote" ? "مقدَّم إلى" : "العميل"}</span><span class="ltr">${d.kind === "quote" ? "Prepared for" : "Customer"}</span></h3>
        <div style="font-weight:700;font-size:11px">${esc(b.name_ar)}</div>
        ${b.name_en ? `<div class="en">${esc(b.name_en)}</div>` : ""}
        <div class="kv" style="margin-top:3px">
          ${b.vat_number ? kv("الرقم الضريبي", "VAT No", `<span class="num">${esc(b.vat_number)}</span>`) : ""}
          ${isCompany && b.cr_number ? kv("السجل التجاري", "CR No", `<span class="num">${esc(b.cr_number)}</span>`) : ""}
          ${b.address_ar || b.city ? kv("العنوان", "Address", esc([b.address_ar, b.city, b.postal_code].filter(Boolean).join("، "))) : ""}
          ${b.phone ? kv("الجوال", "Phone", `<span class="num">${esc(b.phone)}</span>`) : ""}
        </div>
      </div>
    </div>
    ${d.reference ? `<div class="ref">مرجع: الفاتورة رقم <b class="num">${esc(d.reference.number)}</b> · Reference invoice<br>السبب / Reason: ${esc(d.reference.reason)}</div>` : ""}

    <table class="items">
      <thead><tr>
        <th style="width:22px">#</th>
        <th>الوصف<small>Description</small></th>
        <th style="width:48px">الكمية<small>Qty</small></th>
        <th style="width:48px">الوحدة<small>Unit</small></th>
        <th style="width:62px">سعر الوحدة<small>Unit price</small></th>
        ${showDiscount ? `<th style="width:52px">الخصم<small>Discount</small></th>` : ""}
        <th style="width:70px">الخاضع للضريبة<small>Taxable amt</small></th>
        <th style="width:58px">الضريبة<small>VAT</small></th>
        <th style="width:76px">الإجمالي<small>Total incl. VAT</small></th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table>

    <div class="bottom">
      <div>
        <div class="words">
          <b>المبلغ كتابةً:</b> ${esc(amountInArabicWords(d.totals.total))}<br>
          <span class="ltr" style="display:block;text-align:left"><b>Amount in words:</b> ${esc(amountInEnglishWords(d.totals.total))}</span>
        </div>
        ${bank}
      </div>
      <div>
        <div class="totals">
          <div class="r"><span>المجموع <small>Subtotal</small></span><span class="num">${money(d.totals.subtotal)}</span></div>
          ${d.totals.discount_total > 0 ? `<div class="r"><span>الخصم <small>Discount</small></span><span class="num">-${money(d.totals.discount_total)}</span></div>` : ""}
          <div class="r"><span>الإجمالي الخاضع للضريبة <small>Total taxable amount</small></span><span class="num">${money(d.totals.taxable_amount)}</span></div>
          <div class="r"><span>ضريبة القيمة المضافة 15% <small>VAT 15%</small></span><span class="num">${money(d.totals.vat_total)}</span></div>
          <div class="r grand"><span>الإجمالي شامل الضريبة <small>Total incl. VAT (SAR)</small></span><span class="num">${money(d.totals.total)}</span></div>
          ${paid}
        </div>
        ${qr ? `<div class="qr" style="margin-top:8px"><img src="${qr}" alt="ZATCA QR"></div>` : ""}
      </div>
    </div>

    ${d.terms ? `<div class="section"><h4>الشروط والأحكام · Terms &amp; Conditions</h4>${nl2br(d.terms)}</div>` : ""}
    ${d.notes ? `<div class="section"><h4>ملاحظات · Notes</h4>${nl2br(d.notes)}</div>` : ""}

    <div class="footer">
      <span>${esc(s.name_ar)} · <span class="num">${esc(s.vat_number)}</span></span>
      <span class="ltr">${esc(t.en)} ${esc(d.number ?? "")}</span>
    </div>
  </div>`;

  return wrap(fonts, `${t.ar} ${d.number ?? ""}`, body, opts);
}

function wrap(fonts: string, docTitle: string, body: string, opts: RenderOptions) {
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>${esc(docTitle)}</title>
<style>${fonts}\n${BASE_CSS}</style></head>
<body class="${opts.mode === "screen" ? "screen" : ""}">${opts.topBar ?? ""}${body}</body></html>`;
}

// ---------------------------------------------------------------------
// كشف حساب العميل
// ---------------------------------------------------------------------

export interface StatementLine {
  entry_date: string;
  doc_type: "opening" | "invoice" | "payment" | "credit_note";
  doc_id?: string | null;
  doc_number: string | null;
  description: string | null;
  debit: number;
  credit: number;
  balance: number;
  method?: PaymentMethod | null;
}

export async function renderStatementHtml(args: {
  seller: Partial<CompanySettings>; customer: Partial<Customer>; from: string; to: string;
  lines: StatementLine[]; logoDataUrl?: string | null;
}, opts: RenderOptions): Promise<string> {
  const { seller, customer, from, to, lines } = args;
  const fonts = await fontFaceCss();
  const typeLabel: Record<StatementLine["doc_type"], string> = {
    opening: "رصيد افتتاحي · Opening balance", invoice: "فاتورة · Invoice", payment: "دفعة · Payment", credit_note: "إشعار دائن · Credit note",
  };
  const totalDebit = lines.reduce((s, l) => s + Number(l.debit), 0);
  const totalCredit = lines.reduce((s, l) => s + Number(l.credit), 0);
  const closing = lines.length ? Number(lines[lines.length - 1].balance) : 0;

  const rows = lines.map((l) => `
    <tr>
      <td class="num">${esc(gregorian(l.entry_date))}</td>
      <td class="desc">${esc(typeLabel[l.doc_type])}${l.method ? ` — ${esc(PAYMENT_METHOD[l.method].ar)}` : ""}${l.description ? `<div class="en" style="text-align:right">${esc(l.description)}</div>` : ""}</td>
      <td class="num">${esc(l.doc_number ?? "")}</td>
      <td class="num">${Number(l.debit) ? money(l.debit) : ""}</td>
      <td class="num">${Number(l.credit) ? money(l.credit) : ""}</td>
      <td class="num"><b>${money(l.balance)}</b></td>
    </tr>`).join("");

  const body = `
  <div class="sheet">
    ${sellerBlock(seller, args.logoDataUrl)}
    <div class="title"><div class="t">كشف حساب<span class="ltr">Statement of Account</span></div>
      <div class="num">${esc(gregorian(from))} → ${esc(gregorian(to))}</div></div>
    <div class="grid">
      <div class="box"><h3><span>العميل</span><span class="ltr">Customer</span></h3>
        <div style="font-weight:700">${esc(customer.name_ar)}</div>${customer.name_en ? `<div class="en">${esc(customer.name_en)}</div>` : ""}
        ${customer.vat_number ? `<div>الرقم الضريبي / VAT: <span class="num">${esc(customer.vat_number)}</span></div>` : ""}</div>
      <div class="box"><h3><span>الفترة</span><span class="ltr">Period</span></h3>
        <div class="kv">${kv("من", "From", dateBoth(from))}${kv("إلى", "To", dateBoth(to))}</div></div>
    </div>
    <table class="items">
      <thead><tr><th style="width:70px">التاريخ<small>Date</small></th><th>البيان<small>Description</small></th><th style="width:90px">المرجع<small>Ref</small></th>
        <th style="width:80px">مدين<small>Debit</small></th><th style="width:80px">دائن<small>Credit</small></th><th style="width:85px">الرصيد<small>Balance</small></th></tr></thead>
      <tbody>${rows || `<tr><td colspan="6">لا توجد حركات · No transactions</td></tr>`}</tbody>
    </table>
    <div class="bottom"><div></div>
      <div class="totals">
        <div class="r"><span>إجمالي المدين <small>Total debit</small></span><span class="num">${money(totalDebit)}</span></div>
        <div class="r"><span>إجمالي الدائن <small>Total credit</small></span><span class="num">${money(totalCredit)}</span></div>
        <div class="r grand"><span>الرصيد الختامي <small>Closing balance (SAR)</small></span><span class="num">${money(closing)}</span></div>
      </div></div>
    <div class="footer"><span>${esc(seller.name_ar)}</span><span class="num">${esc(new Date().toISOString().slice(0, 10))}</span></div>
  </div>`;
  return wrap(fonts, `كشف حساب ${customer.name_ar ?? ""}`, body, opts);
}
