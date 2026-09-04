"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowsClockwise,
  ArrowsLeftRight,
  Bank,
  BookOpen,
  Buildings,
  Calendar,
  ChartBar,
  ClipboardText,
  Cube,
  Factory,
  FileText,
  Gear,
  House,
  ListNumbers,
  MapPin,
  Money,
  Package,
  Shield,
  ShoppingCart,
  Stack,
  Star,
  Storefront,
  Scales,
  Tag,
  Truck,
  Users,
  Wallet,
  type Icon,
} from "@phosphor-icons/react";
import { MODULE_GROUPS } from "@/lib/erp-types";

const ICONS: Record<string, Icon> = {
  House,
  Stack,
  Scales,
  Cube,
  Tag,
  Star,
  Money,
  ChartBar,
  Storefront,
  Package,
  ClipboardText,
  ShoppingCart,
  Truck,
  Bank,
  Wallet,
  ArrowsLeftRight,
  ArrowsClockwise,
  BookOpen,
  ListNumbers,
  Calendar,
  Gear,
  Factory,
  Buildings,
  MapPin,
  Users,
  Shield,
  FileText,
};

export function Sidebar() {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-black/5 px-5 dark:border-white/[0.08]">
        <div className="flex size-9 items-center justify-center rounded-xl bg-foreground text-background">
          <span className="font-heading text-xs font-bold tracking-tight">D</span>
        </div>
        <div className="flex flex-col leading-tight">
          <span className="font-heading text-sm font-semibold tracking-tight">Deral ERP</span>
          <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            Back-office
          </span>
        </div>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {MODULE_GROUPS.map((section) => (
          <div key={section.label}>
            <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground/80">
              {section.label}
            </p>
            <div className="flex flex-col gap-0.5">
              {section.items.map((item) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                const Icon = ICONS[item.icon] ?? Cube;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={
                      isActive
                        ? "flex items-center gap-3 rounded-xl bg-black/[0.05] px-2.5 py-2 text-[13px] font-medium text-foreground transition-colors duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] dark:bg-white/10"
                        : "flex items-center gap-3 rounded-xl px-2.5 py-2 text-[13px] text-muted-foreground transition-colors duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-black/[0.03] hover:text-foreground dark:hover:bg-white/5"
                    }
                  >
                    <Icon className="size-4" weight={isActive ? "duotone" : "light"} />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-black/5 p-4 dark:border-white/[0.08]">
        <div className="rounded-2xl bg-black/[0.03] p-px dark:bg-white/[0.06]">
          <div className="rounded-[calc(1rem-1px)] bg-card px-3.5 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              Versi
            </p>
            <p className="mt-0.5 text-sm font-medium">0.1 · MVP</p>
          </div>
        </div>
      </div>
    </div>
  );
}