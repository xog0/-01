export type Role = "admin" | "sales";
export type CustomerType = "company" | "individual";
export type QuoteStatus = "draft" | "sent" | "accepted" | "rejected" | "converted";
export type InvoiceStatus = "draft" | "issued" | "sent" | "partially_paid" | "paid" | "overdue" | "cancelled";
export type InvoiceType = "standard" | "simplified";
export type PaymentMethod = "bank_transfer" | "mada" | "cash";
export type Frequency = "monthly" | "quarterly" | "yearly";
export type DocKind = "quote" | "invoice" | "credit_note";

export interface Profile {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  role: Role;
  is_active: boolean;
  created_at: string;
}

export interface CompanySettings {
  name_ar: string;
  name_en: string;
  vat_number: string;
  cr_number: string | null;
  address_ar: string | null;
  address_en: string | null;
  city_ar: string | null;
  city_en: string | null;
  postal_code: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  bank_name: string | null;
  iban: string | null;
  account_holder: string | null;
  logo_path: string | null;
  default_terms: string | null;
  default_notes: string | null;
  quote_validity_days: number;
  payment_terms_days: number;
  reminders_enabled: boolean;
  reminder_days_before: number;
  reminder_on_due_date: boolean;
  reminder_days_after: number[];
}

export interface Customer {
  id: string;
  type: CustomerType;
  name_ar: string;
  name_en: string | null;
  vat_number: string | null;
  cr_number: string | null;
  address_ar: string | null;
  address_en: string | null;
  city: string | null;
  postal_code: string | null;
  phone: string | null;
  email: string | null;
  reminders_enabled: boolean;
  notes: string | null;
  created_by: string;
  created_at: string;
}

export interface Product {
  id: string;
  sku: string | null;
  name_ar: string;
  name_en: string | null;
  unit_price: number;
  unit: string;
  is_taxable: boolean;
  is_active: boolean;
}

export interface DocItem {
  id?: string;
  position?: number;
  product_id: string | null;
  description_ar: string;
  description_en: string | null;
  unit: string;
  quantity: number;
  unit_price: number;
  discount_percent: number;
  vat_rate: number;
  line_subtotal?: number;
  discount_amount?: number;
  net_amount?: number;
  vat_amount?: number;
  line_total?: number;
}

interface DocBase {
  id: string;
  number: string | null;
  customer_id: string;
  issue_date: string;
  subtotal: number;
  discount_total: number;
  taxable_amount: number;
  vat_total: number;
  total: number;
  notes: string | null;
  terms: string | null;
  public_token: string;
  pdf_path: string | null;
  sent_at: string | null;
  created_by: string;
  created_at: string;
  updated_at?: string;
}

export interface Quote extends DocBase {
  number: string;
  status: QuoteStatus;
  valid_until: string;
  invoice_id: string | null;
}

export interface Invoice extends DocBase {
  invoice_type: InvoiceType;
  status: InvoiceStatus;
  due_date: string;
  issued_at: string | null;
  quote_id: string | null;
  recurring_id: string | null;
  amount_paid: number;
  amount_credited: number;
  balance: number;
  seller_snapshot: Partial<CompanySettings> | null;
  buyer_snapshot: Partial<Customer> | null;
  qr_payload: string | null;
}

export interface CreditNote extends DocBase {
  number: string;
  invoice_id: string;
  reason: string;
  issued_at: string;
  seller_snapshot: Partial<CompanySettings>;
  buyer_snapshot: Partial<Customer>;
  qr_payload: string | null;
}
