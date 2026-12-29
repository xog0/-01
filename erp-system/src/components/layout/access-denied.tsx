import { ShieldX } from "lucide-react";

/** Shown instead of a page when the user lacks the needed permission. */
export function AccessDenied() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-16 text-center">
      <ShieldX className="size-10 text-destructive" aria-hidden />
      <h1 className="text-xl font-bold">غير مسموح</h1>
      <p className="text-muted-foreground">ليس لديك صلاحية لفتح هذه الصفحة.</p>
    </div>
  );
}
