import { requireAdmin } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { dateTime } from "@/lib/format";

export const metadata = { title: "سجل التدقيق" };

const TABLES: Record<string, string> = {
  quotes: "عرض سعر", invoices: "فاتورة", credit_notes: "إشعار دائن", payments: "دفعة", customers: "عميل",
  products: "منتج", company_settings: "الإعدادات", profiles: "مستخدم", recurring_invoices: "فاتورة متكررة",
};
const ACTIONS: Record<string, string> = { insert: "إنشاء", update: "تعديل", delete: "حذف" };
const HIDDEN = new Set(["id", "created_at", "created_by", "updated_at", "updated_by", "public_token", "seller_snapshot", "buyer_snapshot", "qr_payload"]);

function summarize(action: string, changes: Record<string, unknown> | null) {
  if (!changes) return "";
  if (action === "update") {
    return Object.entries(changes).filter(([k]) => !HIDDEN.has(k)).map(([k, v]) => {
      const c = v as { old: unknown; new: unknown };
      return `${k}: ${JSON.stringify(c.old)} ← ${JSON.stringify(c.new)}`;
    }).join(" · ");
  }
  const c = changes as Record<string, unknown>;
  return [c.number, c.name_ar, c.total != null ? `الإجمالي ${c.total}` : null, c.amount != null ? `المبلغ ${c.amount}` : null].filter(Boolean).join(" · ");
}

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ table?: string; page?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  const page = Math.max(1, Number(sp.page) || 1);
  const size = 100;
  let q = supabase.from("audit_log").select("*, actor:profiles(full_name)").order("created_at", { ascending: false })
    .range((page - 1) * size, page * size - 1);
  if (sp.table && sp.table in TABLES) q = q.eq("table_name", sp.table);
  const { data } = await q;

  return (
    <>
      <PageHeader title="سجل التدقيق" subtitle="من أنشأ كل مستند أو عدّله ومتى" />
      <form className="mb-4 flex gap-2">
        <select name="table" defaultValue={sp.table ?? ""} className="input w-48">
          <option value="">كل السجلات</option>
          {Object.entries(TABLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button className="btn-secondary">تصفية</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>الوقت</th><th>المستخدم</th><th>الإجراء</th><th>السجل</th><th>التفاصيل</th></tr></thead>
          <tbody>
            {(data ?? []).map((r) => (
              <tr key={r.id}>
                <td className="num whitespace-nowrap">{dateTime(r.created_at)}</td>
                <td>{(r.actor as { full_name: string } | null)?.full_name ?? "النظام"}</td>
                <td>{ACTIONS[r.action]}</td>
                <td>{TABLES[r.table_name] ?? r.table_name}</td>
                <td className="max-w-md truncate text-xs text-slate-600" title={summarize(r.action, r.changes)}>{summarize(r.action, r.changes)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex gap-2">
        {page > 1 && <a className="btn-secondary btn-sm" href={`?page=${page - 1}${sp.table ? `&table=${sp.table}` : ""}`}>السابق</a>}
        {(data?.length ?? 0) === size && <a className="btn-secondary btn-sm" href={`?page=${page + 1}${sp.table ? `&table=${sp.table}` : ""}`}>التالي</a>}
      </div>
    </>
  );
}
