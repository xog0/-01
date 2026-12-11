import Link from "next/link";
import type { Tone } from "@/lib/labels";
import { money } from "@/lib/format";

export function PageHeader({ title, subtitle, actions, back }: {
  title: React.ReactNode; subtitle?: React.ReactNode; actions?: React.ReactNode; back?: string;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        {back && <Link href={back} className="mb-1 inline-block text-sm text-slate-500 hover:text-slate-700">→ رجوع</Link>}
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        {subtitle && <div className="mt-1 text-sm text-slate-500">{subtitle}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

const TONES: Record<Tone, string> = {
  gray: "bg-slate-100 text-slate-700",
  blue: "bg-blue-50 text-blue-700",
  green: "bg-emerald-50 text-emerald-700",
  red: "bg-red-50 text-red-700",
  amber: "bg-amber-50 text-amber-800",
  violet: "bg-violet-50 text-violet-700",
};

export function Badge({ tone = "gray", children }: { tone?: Tone; children: React.ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${TONES[tone]}`}>{children}</span>;
}

export function Money({ value, className = "" }: { value: number | string | null | undefined; className?: string }) {
  return <span className={`num ${className}`}>{money(value)}</span>;
}

export function Alert({ tone = "red", children }: { tone?: "red" | "green" | "amber" | "blue"; children: React.ReactNode }) {
  const c = { red: "bg-red-50 text-red-800 border-red-200", green: "bg-emerald-50 text-emerald-800 border-emerald-200",
    amber: "bg-amber-50 text-amber-900 border-amber-200", blue: "bg-blue-50 text-blue-800 border-blue-200" }[tone];
  return <div className={`mb-4 rounded-lg border p-3 text-sm ${c}`}>{children}</div>;
}

/** يعرض رسائل ?error= و ?ok= القادمة من إجراءات الخادم */
export function Flash({ error, ok }: { error?: string; ok?: string }) {
  return (
    <>
      {error && <Alert tone="red">{error}</Alert>}
      {ok && <Alert tone="green">{ok}</Alert>}
    </>
  );
}

export function EmptyState({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-3 p-12 text-center text-slate-500">
      <p>{title}</p>
      {action}
    </div>
  );
}

export function Field({ label, children, hint, className = "" }: {
  label: string; children: React.ReactNode; hint?: string; className?: string;
}) {
  return (
    <div className={className}>
      <label className="label">{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function Stat({ label, value, hint, tone }: { label: string; value: React.ReactNode; hint?: React.ReactNode; tone?: "red" | "green" }) {
  return (
    <div className="card p-4">
      <div className="text-sm text-slate-500">{label}</div>
      <div className={`mt-1 text-2xl font-bold ${tone === "red" ? "text-red-600" : tone === "green" ? "text-emerald-700" : "text-slate-900"}`}>{value}</div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </div>
  );
}
