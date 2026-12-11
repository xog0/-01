import { money } from "@/lib/format";

/** يحوّل الأرقام السعودية الشائعة (05xxxxxxxx / 5xxxxxxxx / +9665…) إلى صيغة دولية لرابط wa.me */
export function normalizePhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  let d = phone.replace(/[^\d]/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("05") && d.length === 10) d = "966" + d.slice(1);
  else if (d.startsWith("5") && d.length === 9) d = "966" + d;
  return d.length >= 8 && d.length <= 15 ? d : null;
}

export function whatsappMessage(p: { titleAr: string; titleEn: string; number: string; total: number; customer: string; company: string; link: string }) {
  return [
    `مرحبًا ${p.customer}،`,
    `مرفق ${p.titleAr} رقم ${p.number} بمبلغ ${money(p.total)} ر.س شامل الضريبة.`,
    `للاطلاع والتحميل: ${p.link}`,
    "",
    `${p.titleEn} ${p.number} — SAR ${money(p.total)}`,
    p.link,
    "",
    p.company,
  ].join("\n");
}

export function whatsappUrl(phone: string | null, text: string) {
  const base = phone ? `https://wa.me/${phone}` : "https://wa.me/";
  return `${base}?text=${encodeURIComponent(text)}`;
}
