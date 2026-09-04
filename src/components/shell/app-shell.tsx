"use client";

import { useEffect, useState, type ReactNode } from "react";
import { X } from "@phosphor-icons/react";
import { Sidebar } from "@/components/shell/sidebar";
import { Header } from "@/components/shell/header";

export function AppShell({ children }: { children: ReactNode }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    function onToggle() {
      setMobileNavOpen((open) => !open);
    }
    window.addEventListener("erp:toggle-nav", onToggle);
    return () => window.removeEventListener("erp:toggle-nav", onToggle);
  }, []);

  return (
    <div className="flex min-h-[100dvh] bg-muted/30">
      <aside className="sticky top-0 hidden h-[100dvh] w-64 shrink-0 border-r border-black/5 bg-background lg:block dark:border-white/[0.08]">
        <Sidebar />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>

      {mobileNavOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-72 border-r border-black/5 bg-background shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] dark:border-white/[0.08]">
            <button
              type="button"
              className="absolute right-3 top-4 z-10 flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Tutup menu"
            >
              <X className="size-4" weight="light" />
            </button>
            <Sidebar />
          </div>
        </div>
      ) : null}
    </div>
  );
}