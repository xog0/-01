// قراءة متغيرات البيئة مع رسالة واضحة عند غيابها
function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`متغير البيئة ${name} غير مضبوط — راجع .env.example`);
  return value;
}

export const env = {
  supabaseUrl: () => required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL),
  supabaseAnonKey: () => required("NEXT_PUBLIC_SUPABASE_ANON_KEY", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  serviceRoleKey: () => required("SUPABASE_SERVICE_ROLE_KEY", process.env.SUPABASE_SERVICE_ROLE_KEY),
  appUrl: () => (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, ""),
  resendKey: () => required("RESEND_API_KEY", process.env.RESEND_API_KEY),
  emailFrom: () => required("EMAIL_FROM", process.env.EMAIL_FROM),
  emailReplyTo: () => process.env.EMAIL_REPLY_TO || undefined,
  cronSecret: () => required("CRON_SECRET", process.env.CRON_SECRET),
};
