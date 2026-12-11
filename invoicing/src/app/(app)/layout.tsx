import { requireUser } from "@/lib/auth";
import { Nav, type NavItem } from "@/components/nav";

const MAIN: NavItem[] = [
  { href: "/", label: "لوحة التحكم", icon: "◧" },
  { href: "/quotes", label: "عروض الأسعار", icon: "✎" },
  { href: "/invoices", label: "الفواتير", icon: "▤" },
  { href: "/credit-notes", label: "الإشعارات الدائنة", icon: "↺" },
  { href: "/payments", label: "الدفعات", icon: "﷼" },
  { href: "/recurring", label: "الفواتير المتكررة", icon: "⟳" },
  { href: "/reports", label: "التقارير", icon: "▥" },
  { href: "/customers", label: "العملاء", icon: "☺" },
  { href: "/products", label: "المنتجات", icon: "▣" },
];

const ADMIN: NavItem[] = [
  { href: "/settings", label: "الإعدادات", icon: "⚙" },
  { href: "/users", label: "المستخدمون", icon: "♟" },
  { href: "/audit", label: "سجل التدقيق", icon: "☰" },
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile, isAdmin } = await requireUser();
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-e border-slate-200 bg-white p-4 md:flex print:hidden">
        <div className="mb-6 flex items-center gap-2 px-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 font-bold text-white">ف</div>
          <span className="font-bold">نظام الفواتير</span>
        </div>
        <Nav items={MAIN} />
        {isAdmin && (
          <>
            <div className="mb-1 mt-6 px-3 text-xs font-semibold text-slate-400">الإدارة</div>
            <Nav items={ADMIN} />
          </>
        )}
        <div className="mt-auto border-t border-slate-100 pt-4">
          <div className="px-2 text-sm font-medium">{profile.full_name}</div>
          <div className="px-2 text-xs text-slate-500">{isAdmin ? "مدير" : "مندوب مبيعات"}</div>
          <form action="/auth/signout" method="post" className="mt-2">
            <button className="btn-ghost btn-sm w-full justify-start">تسجيل الخروج</button>
          </form>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white p-3 md:hidden">
          <span className="font-bold">نظام الفواتير</span>
          <details className="relative">
            <summary className="btn-secondary btn-sm cursor-pointer list-none">القائمة</summary>
            <div className="absolute end-0 z-20 mt-2 w-56 rounded-xl border bg-white p-2 shadow-lg">
              <Nav items={isAdmin ? [...MAIN, ...ADMIN] : MAIN} />
              <form action="/auth/signout" method="post"><button className="btn-ghost btn-sm mt-2 w-full">تسجيل الخروج</button></form>
            </div>
          </details>
        </header>
        <main className="mx-auto max-w-6xl p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
