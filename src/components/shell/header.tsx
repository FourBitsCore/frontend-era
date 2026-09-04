"use client";

import { CaretDown, List, SignOut, UserCircle } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CompanySwitcher } from "@/components/shell/company-switcher";

export function Header() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const clear = useAuthStore((s) => s.clear);

  function signOut() {
    clear();
    router.replace("/login");
  }

  return (
    <header className="supports-[backdrop-filter]:bg-background/70 sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-black/5 bg-background/60 px-4 backdrop-blur-xl sm:px-6 dark:border-white/[0.08] dark:bg-background/40">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="size-9 rounded-full text-muted-foreground lg:hidden"
          aria-label="Menu navigasi"
          onClick={() => window.dispatchEvent(new Event("erp:toggle-nav"))}
        >
          <List className="size-5" weight="light" />
        </Button>
        <CompanySwitcher />
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className="h-9 gap-2 rounded-full px-2 text-sm font-medium active:scale-[0.98]"
          >
            <span className="flex size-6 items-center justify-center rounded-full bg-black/[0.06] dark:bg-white/10">
              <UserCircle className="size-4" weight="light" />
            </span>
            <span className="hidden max-w-40 truncate sm:inline">
              {user ? user.fullName || user.username : "…"}
            </span>
            <CaretDown className="size-3.5 text-muted-foreground" weight="light" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="flex flex-col gap-0.5">
            <span className="text-sm font-medium text-foreground">
              {user ? user.fullName : "…"}
            </span>
            <span className="text-xs font-normal text-muted-foreground">
              {user ? user.email : "…"}
            </span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={signOut} className="gap-2 text-destructive focus:text-destructive">
            <SignOut className="size-4" weight="light" />
            Keluar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}