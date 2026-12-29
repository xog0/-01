import { Suspense } from "react";

import { UserMenu } from "@/components/layout/user-menu";

export function AppHeader() {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b px-4 md:px-6">
      <span className="font-semibold md:hidden">نظام ERP</span>
      <span className="hidden text-sm text-muted-foreground md:inline">نظام إدارة موارد المؤسسة</span>
      <Suspense>
        <UserMenu />
      </Suspense>
    </header>
  );
}
