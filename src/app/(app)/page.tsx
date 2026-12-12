"use client";

import {
  Cube,
  Storefront,
  ClipboardText,
  TrendUp,
  TrendDown,
  WarningCircle,
  ArrowRight,
  Receipt,
  HandCoins,
  FileText,
  WarningOctagon,
  Users,
  UserCircle,
  type Icon,
} from "@phosphor-icons/react";
import { useAuthStore } from "@/stores/auth";
import { formatMoney, formatQuantity, formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { SkeletonRows } from "@/components/loading-state";
import { StatusBadge } from "@/components/status-badge";
import Link from "next/link";
import { useDashboardQueries, buildMonthlyTrend } from "./dashboard-queries";

function toNumber(value: string | null | undefined): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function StatCard({
  label,
  value,
  hint,
  loading,
  icon: Icon,
  tone = "neutral",
}: {
  label: string;
  value: string;
  hint: string;
  loading?: boolean;
  icon?: typeof TrendUp;
  tone?: "neutral" | "positive" | "negative";
}) {
  const toneClass =
    tone === "positive"
      ? "text-green-600 dark:text-green-400"
      : tone === "negative"
        ? "text-red-600 dark:text-red-400"
        : "";
  return (
    <div className="rounded-2xl bg-foreground/[0.05] p-px transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.995] dark:bg-white/[0.08]">
      <div className="rounded-[calc(1rem-1px)] bg-card px-5 py-4 ring-1 ring-foreground/[0.04] dark:ring-white/[0.06]">
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            {label}
          </p>
          {Icon ? <Icon className="size-4 text-muted-foreground" weight="light" /> : null}
        </div>
        {loading ? (
          <div className="mt-2 h-7 w-24 animate-pulse rounded-md bg-muted" />
        ) : (
          <p className={`mt-1.5 font-heading text-xl font-semibold tracking-tight tabular-nums ${toneClass}`}>
            {value}
          </p>
        )}
        <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
      </div>
    </div>
  );
}

function Panel({
  title,
  icon: Icon,
  action,
  children,
}: {
  title: string;
  icon: Icon;
  action?: { href: string; label: string };
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-black/5 bg-card dark:border-white/[0.08]">
      <div className="flex items-center justify-between border-b border-black/5 px-5 py-3.5 dark:border-white/[0.08]">
        <div className="flex items-center gap-2">
          <span className="flex size-6 items-center justify-center rounded-lg bg-black/[0.05] text-muted-foreground dark:bg-white/10">
            <Icon className="size-3.5" weight="light" />
          </span>
          <h2 className="font-heading text-sm font-semibold tracking-tight">{title}</h2>
        </div>
        {action ? (
          <Link
            href={action.href}
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            {action.label}
            <ArrowRight className="size-3.5" weight="light" />
          </Link>
        ) : null}
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

function EmptyLine({ text }: { text: string }) {
  return <p className="py-6 text-center text-xs text-muted-foreground">{text}</p>;
}

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const activeCompany = useAuthStore((s) =>
    s.companies.find((c) => c.id === s.activeCompanyId),
  );

  const canReports = hasPermission("reports:read");
  const canStock = hasPermission("stock:read");
  const canInvoices = hasPermission("sales_invoices:read");

  const { receivables, payables, stock, recentInvoices, trendInvoices } = useDashboardQueries(true);

  const receivableRows = receivables.data ?? [];
  const payableRows = payables.data ?? [];
  const stockRows = stock.data?.data ?? [];
  const invoiceRows = recentInvoices.data?.data ?? [];
  const trend = buildMonthlyTrend(trendInvoices.data?.data ?? []);

  const totalReceivable = receivableRows.reduce((sum, r) => sum + toNumber(r.outstanding), 0);
  const totalPayable = payableRows.reduce((sum, r) => sum + toNumber(r.outstanding), 0);
  const stockUnits = stockRows.reduce((sum, r) => sum + toNumber(r.quantity), 0);
  const reservedUnits = stockRows.reduce((sum, r) => sum + toNumber(r.reservedQuantity), 0);

  const topDebtors = [...receivableRows].sort((a, b) => toNumber(b.outstanding) - toNumber(a.outstanding)).slice(0, 5);
  const topCreditors = [...payableRows].sort((a, b) => toNumber(b.outstanding) - toNumber(a.outstanding)).slice(0, 5);
  const lowStock = [...stockRows]
    .filter((r) => toNumber(r.availableQuantity) <= 0)
    .slice(0, 5);

  const trendMax = Math.max(...trend.map((b) => b.total), 1);
  const trendTotal = trend.reduce((sum, b) => sum + b.total, 0);
  const BAR_COLORS = [
    "from-sky-400 to-sky-500",
    "from-emerald-400 to-emerald-500",
    "from-amber-400 to-amber-500",
    "from-violet-400 to-violet-500",
    "from-rose-400 to-rose-500",
    "from-cyan-400 to-cyan-500",
  ];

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
          Ringkasan operasional {activeCompany ? activeCompany.name : "…"}.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Piutang (receivables)"
          value={formatMoney(totalReceivable.toFixed(2))}
          hint={canReports ? `${receivableRows.length} pelanggan` : "Butuh izin laporan"}
          loading={canReports && receivables.isPending}
          icon={TrendUp}
          tone="positive"
        />
        <StatCard
          label="Hutang (payables)"
          value={formatMoney(totalPayable.toFixed(2))}
          hint={canReports ? `${payableRows.length} pemasok` : "Butuh izin laporan"}
          loading={canReports && payables.isPending}
          icon={TrendDown}
          tone="negative"
        />
        <StatCard
          label="Unit stok"
          value={formatQuantity(stockUnits.toFixed(3))}
          hint={canStock ? `${reservedUnits > 0 ? `${formatQuantity(reservedUnits.toFixed(3))} dipesan` : "Semua gudang"}` : "Butuh izin stok"}
          loading={canStock && stock.isPending}
          icon={Cube}
        />
        <StatCard
          label="Invoice terbaru"
          value={canInvoices ? `${invoiceRows.length}` : "—"}
          hint="5 transaksi terakhir"
          loading={canInvoices && recentInvoices.isPending}
          icon={Storefront}
        />
      </div>

      <Panel title="Tren invoice (6 bulan)" icon={TrendUp} action={{ href: "/sales/invoices", label: "Lihat" }}>
        {!canInvoices ? (
          <EmptyLine text="Tidak memiliki izin invoice." />
        ) : trendInvoices.isPending ? (
          <SkeletonRows count={4} />
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex items-end justify-between gap-2">
              {trend.map((bucket, i) => {
                const height = Math.max((bucket.total / trendMax) * 100, bucket.total > 0 ? 6 : 0);
                return (
                  <div key={bucket.key} className="flex flex-1 flex-col items-center gap-2">
                    <span className="text-[10px] font-medium tabular-nums text-muted-foreground">
                      {bucket.total > 0 ? formatMoney(bucket.total.toFixed(0)) : ""}
                    </span>
                    <div className="flex h-32 w-full items-end">
                      <div
                        className={`w-full rounded-t-md bg-gradient-to-t ${BAR_COLORS[i % BAR_COLORS.length]} transition-[height] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]`}
                        style={{ height: `${height}%` }}
                        title={`${bucket.label}: ${formatMoney(bucket.total.toFixed(2))} (${bucket.count} invoice)`}
                      />
                    </div>
                    <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{bucket.label}</span>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-between border-t border-black/5 pt-3 text-xs dark:border-white/[0.08]">
              <span className="text-muted-foreground">Total 6 bulan</span>
              <span className="font-semibold tabular-nums">{formatMoney(trendTotal.toFixed(2))}</span>
            </div>
          </div>
        )}
      </Panel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel title="Piutang teratas" icon={HandCoins} action={{ href: "/sales/invoices", label: "Lihat" }}>
          {!canReports ? (
            <EmptyLine text="Tidak memiliki izin laporan." />
          ) : receivables.isPending ? (
            <SkeletonRows count={4} />
          ) : topDebtors.length === 0 ? (
            <EmptyLine text="Tidak ada piutang." />
          ) : (
            <ul className="flex flex-col divide-y divide-black/5 dark:divide-white/[0.06]">
              {topDebtors.map((row) => (
                <li key={row.customerId} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-black/[0.05] text-muted-foreground dark:bg-white/10">
                      <UserCircle className="size-4" weight="light" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-medium">{row.customerName || "—"}</p>
                      <p className="font-mono text-[11px] text-muted-foreground">{row.customerCode}</p>
                    </div>
                  </div>
                  <span className="shrink-0 tabular-nums font-medium text-green-600 dark:text-green-400">{formatMoney(row.outstanding)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Hutang teratas" icon={Receipt} action={{ href: "/purchasing/invoices", label: "Lihat" }}>
          {!canReports ? (
            <EmptyLine text="Tidak memiliki izin laporan." />
          ) : payables.isPending ? (
            <SkeletonRows count={4} />
          ) : topCreditors.length === 0 ? (
            <EmptyLine text="Tidak ada hutang." />
          ) : (
            <ul className="flex flex-col divide-y divide-black/5 dark:divide-white/[0.06]">
              {topCreditors.map((row) => (
                <li key={row.supplierId} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-black/[0.05] text-muted-foreground dark:bg-white/10">
                      <Users className="size-4" weight="light" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-medium">{row.supplierName || "—"}</p>
                      <p className="font-mono text-[11px] text-muted-foreground">{row.supplierCode}</p>
                    </div>
                  </div>
                  <span className="shrink-0 tabular-nums font-medium text-red-600 dark:text-red-400">{formatMoney(row.outstanding)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Invoice penjualan terbaru" icon={FileText} action={{ href: "/sales/invoices", label: "Semua" }}>
          {!canInvoices ? (
            <EmptyLine text="Tidak memiliki izin invoice." />
          ) : recentInvoices.isPending ? (
            <SkeletonRows count={4} />
          ) : invoiceRows.length === 0 ? (
            <EmptyLine text="Belum ada invoice." />
          ) : (
            <ul className="flex flex-col divide-y divide-black/5 dark:divide-white/[0.06]">
              {invoiceRows.map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-black/[0.05] text-muted-foreground dark:bg-white/10">
                      <Receipt className="size-4" weight="light" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-mono text-xs font-medium">{row.invoiceNumber}</p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {row.customer?.name ?? "—"} · {formatDate(row.invoiceDate)}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <StatusBadge status={row.status} />
                    <span className="tabular-nums text-xs font-medium">{formatMoney(row.totalAmount)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Stok menipis" icon={WarningOctagon} action={{ href: "/inventory/stock", label: "Lihat" }}>
          {!canStock ? (
            <EmptyLine text="Tidak memiliki izin stok." />
          ) : stock.isPending ? (
            <SkeletonRows count={4} />
          ) : lowStock.length === 0 ? (
            <EmptyLine text="Tidak ada stok menipis." />
          ) : (
            <ul className="flex flex-col divide-y divide-black/5 dark:divide-white/[0.06]">
              {lowStock.map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400">
                      <WarningOctagon className="size-4" weight="light" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-medium">{row.variant.variantName}</p>
                      <p className="truncate font-mono text-[11px] text-muted-foreground">{row.variant.sku}</p>
                    </div>
                  </div>
                  <span className="shrink-0 tabular-nums text-xs font-medium text-red-600 dark:text-red-400">
                    {formatQuantity(row.availableQuantity)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div>
        <h2 className="mb-3 font-heading text-sm font-semibold tracking-tight text-muted-foreground">
          Kulik modul
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { label: "Katalog produk", icon: Cube, desc: "Produk, varian, daftar harga", href: "/catalog/products" },
            { label: "Sales & Pembelian", icon: Storefront, desc: "Order, invoice, pengiriman", href: "/sales/orders" },
            { label: "Persetujuan", icon: ClipboardText, desc: "Workflow dan antrian persetujuan", href: "/governance/approvals" },
          ].map(({ label, icon: Icon, desc, href }) => (
            <Button
              key={label}
              variant="outline"
              asChild
              className="h-auto justify-start gap-3 rounded-2xl border-black/5 bg-card px-4 py-4 text-left shadow-none transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-muted/50 active:scale-[0.99] dark:border-white/10"
            >
              <Link href={href}>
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

      {!canReports && !canStock && !canInvoices ? (
        <div className="rounded-2xl border border-dashed border-black/[0.12] px-5 py-6 dark:border-white/[0.12]">
          <div className="flex items-start gap-3">
            <WarningCircle className="mt-0.5 size-5 text-muted-foreground" weight="light" />
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium">Data belum tersedia</p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Akun Anda belum memiliki izin laporan, stok, atau invoice. Hubungi administrator.
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
