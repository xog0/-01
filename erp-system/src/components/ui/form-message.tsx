import { cn } from "@/lib/utils";

/** Shows an action's error or success message. */
export function FormMessage({
  state,
  className,
}: {
  state: { error?: string; success?: string };
  className?: string;
}) {
  if (state.error) {
    return (
      <p role="alert" className={cn("text-sm text-destructive", className)}>
        {state.error}
      </p>
    );
  }
  if (state.success) {
    return (
      <p role="status" className={cn("text-sm text-success", className)}>
        {state.success}
      </p>
    );
  }
  return null;
}
