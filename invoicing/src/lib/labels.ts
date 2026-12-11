import type { CustomerType, InvoiceStatus, InvoiceType, PaymentMethod, QuoteStatus, Frequency } from "./types";

export const UNITS: Record<string, { ar: string; en: string }> = {
  piece: { ar: "قطعة", en: "Piece" },
  box: { ar: "كرتون", en: "Box" },
  pack: { ar: "عبوة", en: "Pack" },
  set: { ar: "طقم", en: "Set" },
  kg: { ar: "كجم", en: "Kg" },
  g: { ar: "جم", en: "g" },
  ton: { ar: "طن", en: "Ton" },
  liter: { ar: "لتر", en: "Liter" },
  meter: { ar: "متر", en: "Meter" },
  sqm: { ar: "م²", en: "m²" },
  roll: { ar: "لفة", en: "Roll" },
  pallet: { ar: "طبلية", en: "Pallet" },
  hour: { ar: "ساعة", en: "Hour" },
  service: { ar: "خدمة", en: "Service" },
};

export const unitLabel = (u: string, lang: "ar" | "en" = "ar") => UNITS[u]?.[lang] ?? u;

export const CUSTOMER_TYPE: Record<CustomerType, string> = { company: "شركة", individual: "فرد" };

export const QUOTE_STATUS: Record<QuoteStatus, { ar: string; en: string; tone: Tone }> = {
  draft: { ar: "مسودة", en: "Draft", tone: "gray" },
  sent: { ar: "مُرسَل", en: "Sent", tone: "blue" },
  accepted: { ar: "مقبول", en: "Accepted", tone: "green" },
  rejected: { ar: "مرفوض", en: "Rejected", tone: "red" },
  converted: { ar: "محوَّل لفاتورة", en: "Invoiced", tone: "violet" },
};

export const INVOICE_STATUS: Record<InvoiceStatus, { ar: string; en: string; tone: Tone }> = {
  draft: { ar: "مسودة", en: "Draft", tone: "gray" },
  issued: { ar: "صادرة", en: "Issued", tone: "blue" },
  sent: { ar: "مُرسَلة", en: "Sent", tone: "blue" },
  partially_paid: { ar: "مدفوعة جزئيًا", en: "Partially paid", tone: "amber" },
  paid: { ar: "مدفوعة", en: "Paid", tone: "green" },
  overdue: { ar: "متأخرة", en: "Overdue", tone: "red" },
  cancelled: { ar: "ملغاة", en: "Cancelled", tone: "gray" },
};

export const INVOICE_TYPE: Record<InvoiceType, { ar: string; en: string }> = {
  standard: { ar: "فاتورة ضريبية", en: "Tax Invoice" },
  simplified: { ar: "فاتورة ضريبية مبسطة", en: "Simplified Tax Invoice" },
};

export const PAYMENT_METHOD: Record<PaymentMethod, { ar: string; en: string }> = {
  bank_transfer: { ar: "تحويل بنكي", en: "Bank transfer" },
  mada: { ar: "مدى", en: "Mada" },
  cash: { ar: "نقدًا", en: "Cash" },
};

export const FREQUENCY: Record<Frequency, string> = {
  monthly: "شهرية",
  quarterly: "ربع سنوية",
  yearly: "سنوية",
};

export type Tone = "gray" | "blue" | "green" | "red" | "amber" | "violet";
