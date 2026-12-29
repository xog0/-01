"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { navItems } from "@/config/navigation";
import { cn } from "@/lib/utils";

const itemClass =
  "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors";
const activeClass = "bg-sidebar-accent font-medium text-sidebar-accent-foreground";
const idleClass = "hover:bg-sidebar-accent/60";

/** Renders only the links whose href the server allowed for this user. */
export function SidebarNav({ allowedHrefs }: { allowedHrefs: string[] }) {
  const pathname = usePathname();
  const items = navItems.filter((item) => allowedHrefs.includes(item.href));

  return (
    <nav className="flex flex-1 flex-col gap-1 p-3" aria-label="القائمة الرئيسية">
      <Link href="/" className={cn(itemClass, pathname === "/" ? activeClass : idleClass)}>
        <Home className="size-4" aria-hidden />
        الرئيسية
      </Link>

      {items.map((item) =>
        item.enabled ? (
          <Link
            key={item.href}
            href={item.href}
            className={cn(itemClass, pathname.startsWith(item.href) ? activeClass : idleClass)}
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
  );
}
