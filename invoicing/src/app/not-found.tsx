import Link from "next/link";
export default function NotFound() {
  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
      <h1 className="text-2xl font-bold">الصفحة غير موجودة</h1>
      <p className="text-slate-500">ربما حُذف المستند أو ليست لديك صلاحية الوصول إليه.</p>
      <Link href="/" className="btn-primary">العودة للرئيسية</Link>
    </main>
  );
}
