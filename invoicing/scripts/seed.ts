/**
 * بيانات تجريبية: 4 مستخدمين (مدير + 3 مندوبين)، بيانات المنشأة، منتجات، عملاء،
 * عروض أسعار وفواتير ودفعات وإشعار دائن.
 *
 * التشغيل:  npm run seed   (يقرأ .env.local)
 * المستندات تُنشأ بتسجيل الدخول بحساب كل مندوب، فتمر عبر RLS تمامًا كالاستخدام الفعلي.
 */
import { config } from "dotenv";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

config({ path: ".env.local" });
config();

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const PASSWORD = process.env.SEED_PASSWORD || "Test@12345";

if (!URL || !ANON || !SERVICE) {
  console.error("اضبط NEXT_PUBLIC_SUPABASE_URL و NEXT_PUBLIC_SUPABASE_ANON_KEY و SUPABASE_SERVICE_ROLE_KEY في .env.local");
  process.exit(1);
}

const admin = createClient(URL, SERVICE, { auth: { persistSession: false } });

const USERS = [
  { email: "admin@example.com", full_name: "عبدالله المدير", role: "admin" },
  { email: "sara@example.com", full_name: "سارة القحطاني", role: "sales" },
  { email: "khalid@example.com", full_name: "خالد العتيبي", role: "sales" },
  { email: "fahad@example.com", full_name: "فهد الدوسري", role: "sales" },
] as const;

function must<R extends { data: unknown; error: { message: string } | null }>(res: R, what: string): NonNullable<R["data"]> {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  return res.data as NonNullable<R["data"]>;
}

async function signIn(email: string): Promise<SupabaseClient> {
  const c = createClient(URL, ANON, { auth: { persistSession: false } });
  must(await c.auth.signInWithPassword({ email, password: PASSWORD }), `دخول ${email}`);
  return c;
}

async function main() {
  const { data: existing } = await admin.from("profiles").select("id").limit(1);
  if (existing?.length) {
    console.log("قاعدة البيانات تحتوي مستخدمين مسبقًا — تم تخطي البيانات التجريبية.");
    return;
  }

  console.log("• إنشاء المستخدمين");
  for (const u of USERS) {
    must(await admin.auth.admin.createUser({
      email: u.email, password: PASSWORD, email_confirm: true,
      user_metadata: { full_name: u.full_name }, app_metadata: { role: u.role },
    }), `مستخدم ${u.email}`);
  }

  const boss = await signIn("admin@example.com");

  console.log("• بيانات المنشأة");
  must(await boss.from("company_settings").update({
    name_ar: "شركة الأفق للتجارة", name_en: "Al Ofuq Trading Co.",
    vat_number: "310122393500003", cr_number: "1010123456",
    address_ar: "طريق الملك فهد، حي العليا", address_en: "King Fahd Road, Al Olaya",
    city_ar: "الرياض", city_en: "Riyadh", postal_code: "12214",
    phone: "+966 11 000 0000", email: "billing@example.com", website: "www.example.com",
    bank_name: "مصرف الراجحي", account_holder: "شركة الأفق للتجارة", iban: "SA0380000000608010167519",
    default_terms: "1. الأسعار بالريال السعودي وتشمل ضريبة القيمة المضافة 15%.\n2. مدة التوريد 7 أيام عمل من تاريخ الاعتماد.\n3. السداد بالتحويل البنكي على الحساب الموضح.",
    quote_validity_days: 15, payment_terms_days: 30,
  }).eq("id", true), "الإعدادات");

  console.log("• المنتجات");
  const products = must(await boss.from("products").insert([
    { sku: "PRT-A4", name_ar: "ورق تصوير A4 (5 رزم)", name_en: "A4 Copy Paper (5 reams)", unit_price: 95, unit: "box" },
    { sku: "TNR-85", name_ar: "حبر طابعة ليزر 85A", name_en: "Laser Toner 85A", unit_price: 240, unit: "piece" },
    { sku: "CHR-EX", name_ar: "كرسي مكتب تنفيذي", name_en: "Executive Office Chair", unit_price: 1150, unit: "piece" },
    { sku: "DSK-160", name_ar: "مكتب خشبي 160 سم", name_en: "Wooden Desk 160cm", unit_price: 1890, unit: "piece" },
    { sku: "MON-27", name_ar: "شاشة 27 بوصة", name_en: "27-inch Monitor", unit_price: 899, unit: "piece" },
    { sku: "CBL-HD", name_ar: "كابل HDMI 2 متر", name_en: "HDMI Cable 2m", unit_price: 35, unit: "piece" },
    { sku: "WTR-330", name_ar: "مياه شرب 330 مل (40 عبوة)", name_en: "Drinking Water 330ml (40 pack)", unit_price: 18.5, unit: "pack" },
    { sku: "BRD-WT", name_ar: "سبورة بيضاء 120×90", name_en: "Whiteboard 120x90", unit_price: 320, unit: "piece" },
  ]).select("id,name_ar,name_en,unit_price,unit"), "المنتجات");

  const sales = await Promise.all(["sara@example.com", "khalid@example.com", "fahad@example.com"].map(signIn));

  console.log("• العملاء");
  const customers = must(await sales[0].from("customers").insert([
    { type: "company", name_ar: "شركة النخبة للمقاولات", name_en: "Elite Contracting Co.", vat_number: "300000000000013", cr_number: "1010000001", city: "الرياض", address_ar: "حي الملقا", phone: "966500000001", email: "ap@elite.example.com" },
    { type: "company", name_ar: "مؤسسة الريادة التعليمية", name_en: "Al Riyadah Education Est.", vat_number: "300000000000023", cr_number: "4030000002", city: "جدة", phone: "966500000002", email: "finance@riyadah.example.com" },
    { type: "company", name_ar: "مستشفى الشفاء الأهلي", name_en: "Al Shifa Hospital", vat_number: "300000000000033", cr_number: "2050000003", city: "الدمام", phone: "966500000003", email: "procurement@shifa.example.com" },
    { type: "individual", name_ar: "محمد بن سعد الغامدي", phone: "966500000004", email: "m.alghamdi@example.com", city: "الرياض" },
    { type: "individual", name_ar: "نورة العبدالله", phone: "966500000005", city: "الخبر", reminders_enabled: false },
  ].map((c) => ({ name_en: null, vat_number: null, cr_number: null, address_ar: null, email: null, reminders_enabled: true, ...c })))
    .select("id,name_ar,type"), "العملاء"); // created_by = المستخدم الحالي تلقائيًا

  const item = (p: typeof products[number], quantity: number, discount_percent = 0) => ({
    product_id: p.id, description_ar: p.name_ar, description_en: p.name_en, unit: p.unit,
    quantity, unit_price: p.unit_price, discount_percent, vat_rate: 15,
  });

  console.log("• عروض الأسعار والفواتير");
  const [sara, khalid, fahad] = sales;

  // سارة: عرض مقبول → فاتورة صادرة مع دفعة جزئية
  const q1 = must(await sara.rpc("save_quote", { p_id: null, p_header: { customer_id: customers[0].id, notes: "شامل التوصيل والتركيب" },
    p_items: [item(products[2], 10, 5), item(products[3], 10, 5), item(products[4], 10)] }), "عرض 1");
  must(await sara.from("quotes").update({ status: "accepted" }).eq("id", q1), "قبول عرض 1");
  const inv1 = must(await sara.rpc("convert_quote_to_invoice", { p_quote_id: q1 }), "تحويل عرض 1");
  must(await sara.rpc("issue_invoice", { p_id: inv1 }), "إصدار فاتورة 1");

  // سارة: فاتورة مبسطة لفرد مدفوعة بالكامل
  const inv2 = must(await sara.rpc("save_invoice", { p_id: null, p_header: { customer_id: customers[3].id },
    p_items: [item(products[2], 1), item(products[5], 2)] }), "فاتورة 2");
  must(await sara.rpc("issue_invoice", { p_id: inv2 }), "إصدار فاتورة 2");

  // خالد: عرض مُرسل + فاتورة صادرة
  const q2 = must(await khalid.rpc("save_quote", { p_id: null, p_header: { customer_id: customers[1].id },
    p_items: [item(products[7], 12), item(products[0], 40, 10)] }), "عرض 2");
  must(await khalid.from("quotes").update({ status: "sent" }).eq("id", q2), "إرسال عرض 2");
  const inv3 = must(await khalid.rpc("save_invoice", { p_id: null, p_header: { customer_id: customers[2].id },
    p_items: [item(products[1], 25), item(products[0], 60)] }), "فاتورة 3");
  must(await khalid.rpc("issue_invoice", { p_id: inv3 }), "إصدار فاتورة 3");

  // فهد: فاتورة ثم إشعار دائن جزئي + مسودة
  const inv4 = must(await fahad.rpc("save_invoice", { p_id: null, p_header: { customer_id: customers[4].id },
    p_items: [item(products[6], 20), item(products[4], 2)] }), "فاتورة 4");
  must(await fahad.rpc("issue_invoice", { p_id: inv4 }), "إصدار فاتورة 4");
  const { data: inv4Items } = await fahad.from("invoice_items").select("id").eq("invoice_id", inv4).order("position");
  must(await fahad.rpc("create_credit_note", { p_invoice_id: inv4, p_reason: "إرجاع شاشة واحدة بسبب عيب مصنعي",
    p_lines: [{ invoice_item_id: inv4Items![1].id, quantity: 1 }] }), "إشعار دائن");
  must(await fahad.rpc("save_quote", { p_id: null, p_header: { customer_id: customers[0].id },
    p_items: [item(products[3], 4)] }), "عرض 3 (مسودة)");

  await seedPayments({ sara, khalid }, { inv1, inv2, inv3 });

  // المرحلة 3: قالب فاتورة شهرية (تُنشأ كمسودة أول كل شهر)
  const rec = await sara.from("recurring_invoices").select("id").limit(1);
  if (!rec.error) {
    console.log("• فاتورة متكررة");
    const now = new Date();
    const firstNext = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString().slice(0, 10);
    must(await sara.from("recurring_invoices").insert({
      title: "توريد مياه شهري للمكاتب", customer_id: customers[0].id, frequency: "monthly", start_date: firstNext,
      due_days: 15, auto_send: false, items: [item(products[6], 30)], notes: "توريد شهري حسب العقد",
    }), "قالب متكرر");
  }

  console.log("\n✓ تمت البيانات التجريبية. الدخول:");
  for (const u of USERS) console.log(`  ${u.role === "admin" ? "مدير " : "مندوب"}  ${u.email}  /  ${PASSWORD}`);
}

// الدفعات (المرحلة 2) — تُتخطى إن لم يكن جدول الدفعات موجودًا بعد
async function seedPayments(c: { sara: SupabaseClient; khalid: SupabaseClient }, ids: { inv1: string; inv2: string; inv3: string }) {
  const probe = await c.sara.from("payments").select("id").limit(1);
  if (probe.error) return;
  console.log("• الدفعات");
  const total = async (client: SupabaseClient, id: string) =>
    Number(must(await client.from("invoices").select("total").eq("id", id).single(), "إجمالي").total);
  const t1 = await total(c.sara, ids.inv1);
  must(await c.sara.from("payments").insert({ invoice_id: ids.inv1, amount: Math.round(t1 * 0.4 * 100) / 100, method: "bank_transfer", reference: "TRX-88231" }), "دفعة 1");
  must(await c.sara.from("payments").insert({ invoice_id: ids.inv2, amount: await total(c.sara, ids.inv2), method: "mada" }), "دفعة 2");
  must(await c.khalid.from("payments").insert({ invoice_id: ids.inv3, amount: 1000, method: "cash" }), "دفعة 3");
}

main().catch((e) => {
  console.error("✗", e.message);
  process.exit(1);
});
