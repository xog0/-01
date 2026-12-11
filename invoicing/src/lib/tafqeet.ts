// المبلغ كتابةً بالعربية والإنجليزية (ريال سعودي / هللة)

type Gender = "m" | "f";

const ONES_M = ["", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة"];
const ONES_F = ["", "واحدة", "اثنتان", "ثلاث", "أربع", "خمس", "ست", "سبع", "ثماني", "تسع"];
const TEENS_M = ["عشرة", "أحد عشر", "اثنا عشر", "ثلاثة عشر", "أربعة عشر", "خمسة عشر", "ستة عشر", "سبعة عشر", "ثمانية عشر", "تسعة عشر"];
const TEENS_F = ["عشر", "إحدى عشرة", "اثنتا عشرة", "ثلاث عشرة", "أربع عشرة", "خمس عشرة", "ست عشرة", "سبع عشرة", "ثماني عشرة", "تسع عشرة"];
const TENS = ["", "", "عشرون", "ثلاثون", "أربعون", "خمسون", "ستون", "سبعون", "ثمانون", "تسعون"];
const HUNDREDS = ["", "مائة", "مائتان", "ثلاثمائة", "أربعمائة", "خمسمائة", "ستمائة", "سبعمائة", "ثمانمائة", "تسعمائة"];

/** 0..999 — construct: العدد مضاف لما بعده (مائتا ريال) */
function arBelowThousand(n: number, g: Gender, construct = false): string {
  const parts: string[] = [];
  const h = Math.floor(n / 100);
  const r = n % 100;
  if (h) parts.push(construct && !r && h === 2 ? "مائتا" : HUNDREDS[h]);
  if (r) {
    const ones = g === "f" ? ONES_F : ONES_M;
    if (r < 10) parts.push(ones[r]);
    else if (r < 20) parts.push((g === "f" ? TEENS_F : TEENS_M)[r - 10]);
    else {
      const o = r % 10;
      const t = Math.floor(r / 10);
      parts.push(o ? `${ones[o]} و${TENS[t]}` : TENS[t]);
    }
  }
  return parts.join(" و");
}

interface Scale {
  value: number;
  one: string; // ألف
  two: string; // ألفان
  plural: string; // آلاف
  acc: string; // ألفًا
}

const SCALES: Scale[] = [
  { value: 1e9, one: "مليار", two: "ملياران", plural: "مليارات", acc: "مليارًا" },
  { value: 1e6, one: "مليون", two: "مليونان", plural: "ملايين", acc: "مليونًا" },
  { value: 1e3, one: "ألف", two: "ألفان", plural: "آلاف", acc: "ألفًا" },
];

// construct: المرتبة هي آخر العدد ويليها المعدود مباشرة (ألفا ريال، أحد عشر ألف ريال)
function scaleWords(count: number, s: Scale, construct: boolean): string {
  if (count === 1) return s.one;
  if (count === 2) return construct ? s.two.slice(0, -1) : s.two;
  const r = count % 100;
  const noun = r >= 3 && r <= 10 ? s.plural : r >= 11 && r <= 99 && !construct ? s.acc : s.one;
  return `${arBelowThousand(count, "m")} ${noun}`;
}

/** عدد صحيح موجب بالكلمات العربية */
export function arabicNumber(n: number, g: Gender = "m", construct = false): string {
  n = Math.floor(Math.abs(n));
  if (n === 0) return "صفر";
  const parts: string[] = [];
  let rest = n;
  for (const s of SCALES) {
    const count = Math.floor(rest / s.value);
    rest %= s.value;
    if (count) parts.push(scaleWords(count, s, construct && rest === 0));
  }
  if (rest) parts.push(arBelowThousand(rest, g, construct));
  return parts.join(" و");
}

interface NounForms {
  gender: Gender;
  one: string; // 1: "ريال سعودي واحد"
  two: string; // 2: "ريالان سعوديان"
  plural: string; // 3–10: "ريالات سعودية"
  acc: string; // 11–99: "ريالًا سعوديًا"
  single: string; // 100، 1000…: "ريال سعودي"
}

const RIYAL: NounForms = { gender: "m", one: "ريال سعودي واحد", two: "ريالان سعوديان", plural: "ريالات سعودية", acc: "ريالًا سعوديًا", single: "ريال سعودي" };
const HALALA: NounForms = { gender: "f", one: "هللة واحدة", two: "هللتان", plural: "هللات", acc: "هللة", single: "هللة" };

function countedNoun(n: number, f: NounForms): string {
  if (n === 1) return f.one;
  if (n === 2) return f.two;
  const r = n % 100;
  const noun = r >= 3 && r <= 10 ? f.plural : r >= 11 && r <= 99 ? f.acc : f.single;
  return `${arabicNumber(n, f.gender, noun === f.single)} ${noun}`;
}

function splitAmount(amount: number): [number, number] {
  const halalas = Math.round(Math.abs(amount) * 100);
  return [Math.floor(halalas / 100), halalas % 100];
}

/** "فقط ألف ومائة وخمسون ريالًا سعوديًا وخمس وعشرون هللة لا غير" */
export function amountInArabicWords(amount: number): string {
  const [riyals, halalas] = splitAmount(amount);
  const parts: string[] = [];
  if (riyals) parts.push(countedNoun(riyals, RIYAL));
  if (halalas) parts.push(countedNoun(halalas, HALALA));
  if (!parts.length) parts.push("صفر ريال سعودي");
  return `فقط ${parts.join(" و")} لا غير`;
}

// ---------------- English ----------------

const EN_ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
  "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const EN_TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
const EN_SCALES: [number, string][] = [[1e9, "Billion"], [1e6, "Million"], [1e3, "Thousand"]];

function enBelowThousand(n: number): string {
  const parts: string[] = [];
  const h = Math.floor(n / 100);
  const r = n % 100;
  if (h) parts.push(`${EN_ONES[h]} Hundred`);
  if (r) {
    if (r < 20) parts.push(EN_ONES[r]);
    else parts.push(r % 10 ? `${EN_TENS[Math.floor(r / 10)]}-${EN_ONES[r % 10]}` : EN_TENS[Math.floor(r / 10)]);
  }
  return parts.join(" ");
}

export function englishNumber(n: number): string {
  n = Math.floor(Math.abs(n));
  if (n === 0) return "Zero";
  const parts: string[] = [];
  let rest = n;
  for (const [value, name] of EN_SCALES) {
    const count = Math.floor(rest / value);
    if (count) parts.push(`${enBelowThousand(count)} ${name}`);
    rest %= value;
  }
  if (rest) parts.push(enBelowThousand(rest));
  return parts.join(" ");
}

/** "One Thousand One Hundred Fifty Saudi Riyals and Twenty-Five Halalas Only" */
export function amountInEnglishWords(amount: number): string {
  const [riyals, halalas] = splitAmount(amount);
  const parts: string[] = [];
  if (riyals || !halalas) parts.push(`${englishNumber(riyals)} Saudi ${riyals === 1 ? "Riyal" : "Riyals"}`);
  if (halalas) parts.push(`${englishNumber(halalas)} ${halalas === 1 ? "Halala" : "Halalas"}`);
  return `${parts.join(" and ")} Only`;
}
