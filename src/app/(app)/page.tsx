"use client";

import { ClipboardText, Cube, Storefront, WarningCircle } from "@phosphor-icons/react";
import { useAuthStore } from "@/stores/auth";
import { formatMoney, formatQuantity } from "@/lib/format";
import { Button } from "@/components/ui/button";
import Link from "next/link";

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-2xl bg-foreground/[0.05] p-px transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.995] dark:bg-white/[0.08]">
      <div className="rounded-[calc(1rem-1px)] bg-card px-5 py-4 ring-1 ring-foreground/[0.04] dark:ring-white/[0.06]">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          {label}
        </p>
        <p className="mt-1.5 font-heading text-xl font-semibold tracking-tight tabular-nums">
          {value}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const activeCompany = useAuthStore((s) =>
    s.companies.find((c) => c.id === s.activeCompanyId),
  );

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1.5">
        <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-muted-foreground">
          {activeCompany ? activeCompany.code : "Tidak ada perusahaan"}
        </span>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Selamat datang, {user ? user.fullName.split(" ")[0] : "…"}
        </h1>
        <p className="text-sm text-muted-foreground">
          Ringkasan operasional {activeCompany ? activeCompany.name : "…"}. Data contoh
          ditampilkan sampai modul tersambung.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Penjualan periode ini" value={formatMoney(null)} hint="Perusahaan aktif" />
        <StatCard label="Nilai stok" value={formatMoney(null)} hint="Semua gudang" />
        <StatCard label="Unit terjual" value={formatQuantity(null)} hint="Periode ini" />
        <StatCard label="Hutang jatuh tempo" value={formatMoney(null)} hint="Usia piutang & hutang" />
      </div>

      <div>
        <h2 className="mb-3 font-heading text-sm font-semibold tracking-tight text-muted-foreground">
          Kulik modul
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { label: "Katalog produk", icon: Cube, desc: "Produk, varian, daftar harga" },
            { label: "Sales & Pembelian", icon: Storefront, desc: "Order, invoice, pengiriman" },
            { label: "Persetujuan", icon: ClipboardText, desc: "Workflow dan antrian persetujuan" },
          ].map(({ label, icon: Icon, desc }) => (
            <Button
              key={label}
              variant="outline"
              asChild
              className="h-auto justify-start gap-3 rounded-2xl border-black/5 bg-card px-4 py-4 text-left shadow-none transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-muted/50 active:scale-[0.99] dark:border-white/10"
            >
              <Link href="/login" onClick={(e) => e.preventDefault()}>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-black/[0.05] dark:bg-white/10">
                  <Icon className="size-4" weight="light" />
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium">{label}</span>
                  <span className="text-xs text-muted-foreground">{desc}</span>
                </span>
              </Link>
            </Button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-dashed border-black/[0.12] px-5 py-6 dark:border-white/[0.12]">
        <div className="flex items-start gap-3">
          <WarningCircle className="mt-0.5 size-5 text-muted-foreground" weight="light" />
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium">Dasbor statis dulu</p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Card KPI dan modul belum tersambung. Bangun query React Query
              (company-scoped) saat modul mulai dikerjakan.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}