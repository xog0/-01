import type { ColumnPoint } from "@/components/charts/column-chart";
import { formatMoney } from "@/lib/inventory/format";
import { fromCents } from "@/lib/money";
import type { SeriesPoint } from "@/lib/reports/aggregate";

// Keys are calendar dates, so they are formatted in UTC (no shifting).
const dayFull = new Intl.DateTimeFormat("ar", { numberingSystem: "latn", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const monthShort = new Intl.DateTimeFormat("ar", { numberingSystem: "latn", month: "short", timeZone: "UTC" });
const monthFull = new Intl.DateTimeFormat("ar", { numberingSystem: "latn", month: "long", year: "numeric", timeZone: "UTC" });

const fromDayKey = (key: string) => new Date(`${key}T00:00:00Z`);
const fromMonthKey = (key: string) => new Date(`${key}-01T00:00:00Z`);

export const monthName = (key: string) => monthFull.format(fromMonthKey(key));

const invoicesText = (n: number) => (n === 0 ? "لا فواتير" : n === 1 ? "فاتورة واحدة" : n === 2 ? "فاتورتان" : `${n} فواتير`);

export function dailyPoints(series: SeriesPoint[]): ColumnPoint[] {
  return series.map((p) => {
    const [, m, d] = p.key.split("-");
    return {
      key: p.key,
      label: `${Number(d)}/${Number(m)}`,
      fullLabel: dayFull.format(fromDayKey(p.key)),
      value: p.valueCents / 100,
      valueText: formatMoney(fromCents(p.valueCents)),
      detail: invoicesText(p.count),
    };
  });
}

export function monthlyPoints(series: SeriesPoint[]): ColumnPoint[] {
  return series.map((p) => ({
    key: p.key,
    label: monthShort.format(fromMonthKey(p.key)),
    fullLabel: monthName(p.key),
    value: p.valueCents / 100,
    valueText: formatMoney(fromCents(p.valueCents)),
    detail: invoicesText(p.count),
  }));
}
