// تنسيق الأرقام والتواريخ (ميلادي + هجري أم القرى) بأرقام لاتينية
const TZ = "Asia/Riyadh";

export function money(value: number | string | null | undefined): string {
  const n = Number(value ?? 0);
  return new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

export function qty(value: number | string): string {
  const n = Number(value);
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 }).format(n);
}

function toDate(value: string | Date): Date {
  if (value instanceof Date) return value;
  // تاريخ بلا وقت (YYYY-MM-DD) يُعامل كظهيرة الرياض لتفادي انزياح اليوم
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00+03:00`) : new Date(value);
}

/** 2026-12-11 */
export function gregorian(value: string | Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(toDate(value));
  return parts;
}

/** 11 ديسمبر 2026 */
export function gregorianLong(value: string | Date, locale: "ar" | "en" = "ar"): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-SA-u-ca-gregory-nu-latn" : "en-GB", {
    timeZone: TZ, day: "numeric", month: "long", year: "numeric",
  }).format(toDate(value));
}

/** 20 جمادى الآخرة 1448 هـ */
export function hijri(value: string | Date): string {
  return new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura-nu-latn", {
    timeZone: TZ, day: "numeric", month: "long", year: "numeric",
  }).format(toDate(value));
}

export function dateTime(value: string | Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false,
  }).format(toDate(value));
}

/** تاريخ اليوم بتوقيت الرياض YYYY-MM-DD */
export function todayRiyadh(): string {
  return gregorian(new Date());
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
