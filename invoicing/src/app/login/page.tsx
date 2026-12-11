import { LoginForm } from "./login-form";

export const metadata = { title: "تسجيل الدخول" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-sm p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600 text-xl font-bold text-white">ف</div>
          <h1 className="text-xl font-bold">نظام الفواتير</h1>
          <p className="mt-1 text-sm text-slate-500">سجّل الدخول للمتابعة</p>
        </div>
        {error === "inactive" && (
          <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">حسابك معطّل. تواصل مع المدير.</p>
        )}
        <LoginForm next={next} />
      </div>
    </main>
  );
}
