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
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-border px-5">
        <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <span className="font-heading text-sm font-bold tracking-tight">D</span>
        </div>
        <div className="flex flex-col leading-tight">
          <span className="font-heading text-base font-semibold text-foreground">Deral ERP</span>
          <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            Back-office
          </span>
        </div>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {MODULE_GROUPS.map((section) => (
          <div key={section.label}>
            <p className="mb-1.5 px-3 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground/70">
              {section.label}
            </p>
            <div className="flex flex-col gap-1">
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
                        ? "group flex items-center gap-3 rounded-lg bg-sidebar-accent px-3 py-2 text-sm font-medium text-sidebar-accent-foreground transition-colors duration-200"
                        : "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground"
                    }
                  >
                    <Icon
                      className={isActive ? "size-5" : "size-5 text-muted-foreground"}
                      weight={isActive ? "fill" : "regular"}
                    />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-border p-4">
        <div className="rounded-xl bg-muted px-3.5 py-3">
          <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            Versi
          </p>
          <p className="mt-0.5 text-sm font-semibold text-foreground">0.1 · MVP</p>
        </div>
      </div>
    </div>
  );
}