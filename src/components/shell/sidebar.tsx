"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { hasRole, type AdminRole } from "@/lib/roles";
import { NAV, isNavActive } from "@/components/shell/nav";

export function Brand() {
  return (
    <Link href="/dashboard" className="flex items-center gap-2.5">
      <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground shadow-sm">
        雲
      </div>
      <div className="leading-tight">
        <p className="text-sm font-semibold">白雲 Bot</p>
        <p className="text-[11px] text-muted-foreground">控制台</p>
      </div>
    </Link>
  );
}

export function NavLinks({
  role,
  onNavigate,
}: {
  role: AdminRole | null;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <nav className="space-y-5">
      {NAV.map((group) => {
        const items = group.items.filter((item) => !item.minRole || hasRole(role, item.minRole));
        if (items.length === 0) return null;
        return (
          <div key={group.title}>
            <p className="px-3 pb-1.5 text-[11px] font-medium tracking-wider text-muted-foreground/80 uppercase">
              {group.title}
            </p>
            <div className="space-y-0.5">
              {items.map((item) => {
                const active = isNavActive(pathname, item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors",
                      active
                        ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                        : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
                    )}
                  >
                    <Icon className="size-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );
}

export function Sidebar({ role }: { role: AdminRole | null }) {
  return (
    <aside className="sticky top-0 hidden h-svh w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
      <div className="flex h-14 items-center border-b border-sidebar-border px-4">
        <Brand />
      </div>
      <div className="scrollbar-thin flex-1 overflow-y-auto px-2 py-4">
        <NavLinks role={role} />
      </div>
    </aside>
  );
}
