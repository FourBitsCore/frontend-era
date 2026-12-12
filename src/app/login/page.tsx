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
        <div className="rounded-2xl border border-border bg-card p-8 shadow-sm sm:p-10">
          <div className="mb-8 flex flex-col items-center gap-3 text-center">
            <div className="flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <span className="font-heading text-lg font-bold">D</span>
            </div>
            <div className="flex flex-col gap-1">
              <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
                Masuk ke Deral ERP
              </h1>
              <p className="text-sm text-muted-foreground">
                Kelola multi-perusahaan, penjualan, dan inventori.
              </p>
            </div>
          </div>
          <Suspense fallback={<div className="py-4 text-center text-sm text-muted-foreground">Memuat…</div>}>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}