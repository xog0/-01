/**
 * Money is handled as integer cents to avoid floating-point errors
 * (0.1 + 0.2 !== 0.3). Safe for client and server.
 */

/** "12.5" | 12.5 | Decimal → 1250. Throws on more than 2 decimals or invalid input. */
export function toCents(value: string | number | { toString(): string }): number {
  const text = typeof value === "string" ? value.trim() : value.toString();
  const match = /^(-)?(\d+)(?:\.(\d{1,2}))?$/.exec(text);
  if (!match) throw new Error(`Invalid money amount: ${text}`);
  const [, sign, whole, fraction = ""] = match;
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return sign ? -cents : cents;
}

/**
 * For SUM() results from the database only. SQLite keeps these decimals as
 * floating point, so a sum can come back as 506.21999999999997. Rounds to the
 * nearest cent. For stored single amounts, keep using the strict toCents().
 */
export function sqlSumToCents(value: number | { toString(): string } | null | undefined): number {
  if (value === null || value === undefined) return 0;
  const n = Number(value.toString());
  if (!Number.isFinite(n)) throw new Error(`Invalid money sum: ${value.toString()}`);
  return Math.round(n * 100);
}

/** 1250 → "12.50" (for storing as Decimal or showing in inputs). */
export function fromCents(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}
