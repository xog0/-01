import { requireAdmin } from "@/lib/auth";
import { Badge, Flash, PageHeader } from "@/components/ui";
import type { Profile } from "@/lib/types";
import { createUser, resetPassword, updateUser } from "./actions";

export const metadata = { title: "المستخدمون" };

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams;
  const { supabase, user } = await requireAdmin();
  const { data: users } = await supabase.from("profiles").select("*").order("created_at").returns<Profile[]>();

  return (
    <>
      <PageHeader title="المستخدمون" subtitle="المدير يرى كل المستندات ويدير الإعدادات؛ المندوب يرى مستنداته فقط" />
      <Flash ok={sp.ok} error={sp.error} />
      <div className="card mb-6 overflow-x-auto">
        <table className="table">
          <thead><tr><th>الاسم</th><th>البريد</th><th>الدور والحالة</th><th>كلمة مرور جديدة</th></tr></thead>
          <tbody>
            {(users ?? []).map((u) => (
              <tr key={u.id}>
                <td className="font-medium">{u.full_name} {u.id === user.id && <Badge tone="blue">أنت</Badge>} {!u.is_active && <Badge tone="red">معطّل</Badge>}</td>
                <td dir="ltr" className="text-end">{u.email}</td>
                <td>
                  <form action={updateUser} className="flex flex-wrap items-center gap-2">
                    <input type="hidden" name="id" value={u.id} />
                    <select name="role" defaultValue={u.role} className="input w-32 py-1">
                      <option value="sales">مندوب مبيعات</option><option value="admin">مدير</option>
                    </select>
                    <label className="flex items-center gap-1 text-sm"><input type="checkbox" name="is_active" defaultChecked={u.is_active} /> نشط</label>
                    <button className="btn-secondary btn-sm">حفظ</button>
                  </form>
                </td>
                <td>
                  <form action={resetPassword} className="flex gap-2">
                    <input type="hidden" name="id" value={u.id} />
                    <input name="password" type="password" minLength={10} required placeholder="••••••••••" className="input w-36 py-1" dir="ltr" autoComplete="new-password" />
                    <button className="btn-ghost btn-sm">تغيير</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form action={createUser} className="card grid gap-4 p-6 md:grid-cols-5">
        <h2 className="font-semibold md:col-span-5">إضافة مستخدم</h2>
        <div><label className="label">الاسم</label><input name="full_name" required className="input" /></div>
        <div><label className="label">البريد</label><input name="email" type="email" required className="input" dir="ltr" /></div>
        <div><label className="label">كلمة المرور المؤقتة</label><input name="password" type="password" required minLength={10} className="input" dir="ltr" autoComplete="new-password" /></div>
        <div><label className="label">الدور</label><select name="role" className="input"><option value="sales">مندوب مبيعات</option><option value="admin">مدير</option></select></div>
        <div className="flex items-end"><button className="btn-primary w-full">إضافة</button></div>
      </form>
    </>
  );
}
