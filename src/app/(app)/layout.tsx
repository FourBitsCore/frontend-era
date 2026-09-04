"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { SpinnerGap } from "@phosphor-icons/react";
import { useAuthStore } from "@/stores/auth";
import { AppShell } from "@/components/shell/app-shell";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const booted = useAuthStore((s) => s.booted);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated());

  useEffect(() => {
    if (booted && !isAuthenticated) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [booted, isAuthenticated, pathname, router]);

  if (!booted || !isAuthenticated) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <SpinnerGap className="size-5 animate-spin text-muted-foreground" weight="light" />
          <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
            Memuat…
          </span>
        </div>
      </div>
    );
  }

  return <AppShell>{children}</AppShell>;
}