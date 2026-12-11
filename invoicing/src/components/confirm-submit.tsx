"use client";
import { useFormStatus } from "react-dom";

/** زر إرسال يطلب تأكيدًا قبل تنفيذ إجراء مهم */
export function ConfirmSubmit({ message, className = "btn-secondary", children }: {
  message?: string; className?: string; children: React.ReactNode;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending}
      onClick={(e) => { if (message && !confirm(message)) e.preventDefault(); }}>
      {pending ? "جارٍ التنفيذ…" : children}
    </button>
  );
}
