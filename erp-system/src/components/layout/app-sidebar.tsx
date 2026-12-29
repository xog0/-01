import { Suspense } from "react";

import { SidebarNav } from "@/components/layout/sidebar-nav";
import { navItems } from "@/config/navigation";
import { can } from "@/lib/auth/permissions";
import { getCurrentUser } from "@/lib/auth/session";

async function PermittedNav() {
  const user = await getCurrentUser();
  const allowedHrefs = navItems
    .filter((item) => can(user, item.permission))
    .map((item) => item.href);

  return <SidebarNav allowedHrefs={allowedHrefs} />;
}

export function AppSidebar() {
  return (
    <aside className="hidden w-64 shrink-0 border-e border-sidebar-border bg-sidebar text-sidebar-foreground md:flex md:flex-col">
      <div className="flex h-16 items-center border-b border-sidebar-border px-6">
        <span className="text-lg font-bold">نظام ERP</span>
      </div>
      <Suspense>
        <PermittedNav />
      </Suspense>
    </aside>
  );
}
