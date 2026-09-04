import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Masuk · Deral ERP",
};

export default function LoginPage() {
  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="rounded-2xl bg-foreground/[0.06] p-px dark:bg-white/[0.08]">
          <div className="rounded-[calc(1rem-1px)] bg-card px-8 py-10">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-muted-foreground">
                Deral ERP
              </span>
              <h1 className="mt-1 font-heading text-2xl font-semibold tracking-tight">
                Masuk ke dasbor
              </h1>
              <p className="text-sm text-muted-foreground">
                Kelola multi-perusahaan, penjualan, dan inventori.
              </p>
            </div>
            <Suspense fallback={<div className="mt-8 py-4 text-center text-sm text-muted-foreground">Memuat…</div>}>
              <LoginForm />
            </Suspense>
          </div>
        </div>
      </div>
    </main>
  );
}