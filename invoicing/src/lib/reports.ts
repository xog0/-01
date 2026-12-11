import { todayRiyadh } from "@/lib/format";

export const PERIODS = {
  month: "هذا الشهر",
  last_month: "الشهر الماضي",
  quarter: "هذا الربع",
  year: "هذه السنة",
  custom: "مخصّص",
} as const;
export type Period = keyof typeof PERIODS;

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const iso = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);

/** يحوّل الفترة المختارة إلى تاريخ بداية ونهاية (بتوقيت الرياض). */
export function periodRange(period: string | undefined, from?: string, to?: string, today = todayRiyadh()) {
  const [y, m] = today.split("-").map(Number);
  const mi = m - 1;
  switch (period) {
    case "last_month": return { period: "last_month" as Period, from: iso(y, mi - 1, 1), to: iso(y, mi, 0) };
    case "quarter": { const q = Math.floor(mi / 3) * 3; return { period: "quarter" as Period, from: iso(y, q, 1), to: iso(y, q + 3, 0) }; }
    case "year": return { period: "year" as Period, from: iso(y, 0, 1), to: iso(y, 11, 31) };
    case "custom":
      if (from && to && DATE.test(from) && DATE.test(to) && from <= to) return { period: "custom" as Period, from, to };
      break;
  }
  return { period: "month" as Period, from: iso(y, mi, 1), to: iso(y, mi + 1, 0) };
}
