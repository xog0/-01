"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { navItems } from "@/config/navigation";
import { cn } from "@/lib/utils";

const itemClass =
  "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors";

export function AppSidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-64 shrink-0 border-e border-sidebar-border bg-sidebar text-sidebar-foreground md:flex md:flex-col">
      <div className="flex h-16 items-center border-b border-sidebar-border px-6">
        <span className="text-lg font-bold">نظام ERP</span>
      </div>

      <nav className="flex flex-1 flex-col gap-1 p-3" aria-label="القائمة الرئيسية">
        <Link
          href="/"
          className={cn(
            itemClass,
            pathname === "/"
              ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
              : "hover:bg-sidebar-accent/60",
          )}
        >
          <Home className="size-4" aria-hidden />
          الرئيسية
        </Link>

        {navItems.map((item) =>
          item.enabled ? (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                itemClass,
                pathname.startsWith(item.href)
                  ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                  : "hover:bg-sidebar-accent/60",
              )}
            >
              <item.icon className="size-4" aria-hidden />
              {item.title}
            </Link>
          ) : (
            <span
              key={item.href}
              aria-disabled="true"
              title={`ستُبنى في المرحلة ${item.phase}`}
              className={cn(itemClass, "cursor-not-allowed text-muted-foreground")}
            >
              <item.icon className="size-4" aria-hidden />
              {item.title}
              <Badge variant="outline" className="ms-auto text-[10px]">
                قريباً
              </Badge>
            </span>
          ),
        )}
      </nav>
    </aside>
  );
}
