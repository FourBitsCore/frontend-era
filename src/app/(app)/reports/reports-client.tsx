"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, toQueryString } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { useAuthStore } from "@/stores/auth";
import { formatDate, formatMoney } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { EmptyState, SkeletonRows } from "@/components/loading-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type ReceivableRow = {
  customerId: string;
  customerCode: string;
  customerName: string;
  outstanding: string;
};

type PayableRow = {
  supplierId: string;
  supplierCode: string;
  supplierName: string;
  outstanding: string;
};

type TrialBalanceRow = {
  accountId: string;
  accountCode: string;
  accountName: string;
  accountType: string;
  totalDebit: string;
  totalCredit: string;
  balance: string;
};

type TrialBalance = {
  asOf: string;
  rows: TrialBalanceRow[];
  grandTotalDebit: string;
  grandTotalCredit: string;
  balanced: boolean;
};

type LedgerRow = {
  journalNumber: string;
  journalDate: string;
  description: string;
  debit: string;
  credit: string;
  balance: string;
};

type GeneralLedger = {
  accountId: string;
  accountCode: string;
  rows: LedgerRow[];
};

type AccountOption = { id: string; accountCode: string; accountName: string };

function today() {
  return new Date().toISOString().slice(0, 10);
}

function ReportTable({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xl border border-black/5 bg-card dark:border-white/[0.08]">
      <Table>{children}</Table>
    </div>
  );
}

function QueryError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-2 py-10 text-sm text-muted-foreground">
      <span>Gagal memuat laporan.</span>
      <Button size="sm" variant="outline" onClick={onRetry}>
        Muat ulang
      </Button>
    </div>
  );
}

function ReceivablesReport() {
  const { data, isPending, error, refetch } = useQuery({
    queryKey: scopedKey(["reports", "receivables"]),
    queryFn: () => api.get<ReceivableRow[]>("/sales-reports/receivables"),
  });

  if (isPending) return <SkeletonRows count={5} />;
  if (error) return <QueryError onRetry={() => refetch()} />;
  if (!data || data.length === 0) {
    return <EmptyState title="Tidak ada piutang" description="Belum ada saldo piutang pelanggan." />;
  }

  return (
    <ReportTable>
      <TableHeader>
        <TableRow>
          <TableHead>Kode</TableHead>
          <TableHead>Pelanggan</TableHead>
          <TableHead className="text-right">Outstanding</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.map((row) => (
          <TableRow key={row.customerId} className="hover:bg-muted/40">
            <TableCell className="font-mono text-xs">{row.customerCode}</TableCell>
            <TableCell className="text-sm font-medium">{row.customerName}</TableCell>
            <TableCell className="text-right text-sm tabular-nums">
              {formatMoney(row.outstanding)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </ReportTable>
  );
}

function PayablesReport() {
  const { data, isPending, error, refetch } = useQuery({
    queryKey: scopedKey(["reports", "payables"]),
    queryFn: () => api.get<PayableRow[]>("/purchase-reports/payables"),
  });

  if (isPending) return <SkeletonRows count={5} />;
  if (error) return <QueryError onRetry={() => refetch()} />;
  if (!data || data.length === 0) {
    return <EmptyState title="Tidak ada hutang" description="Belum ada saldo hutang pemasok." />;
  }

  return (
    <ReportTable>
      <TableHeader>
        <TableRow>
          <TableHead>Kode</TableHead>
          <TableHead>Pemasok</TableHead>
          <TableHead className="text-right">Outstanding</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.map((row) => (
          <TableRow key={row.supplierId} className="hover:bg-muted/40">
            <TableCell className="font-mono text-xs">{row.supplierCode}</TableCell>
            <TableCell className="text-sm font-medium">{row.supplierName}</TableCell>
            <TableCell className="text-right text-sm tabular-nums">
              {formatMoney(row.outstanding)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </ReportTable>
  );
}

function TrialBalanceReport() {
  const [date, setDate] = useState(today());

  const { data, isPending, error, refetch } = useQuery({
    queryKey: scopedKey(["reports", "trial-balance", date]),
    queryFn: () =>
      api.get<TrialBalance>(`/reports/trial-balance${toQueryString({ date })}`),
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="h-9 w-44"
        />
        {data ? (
          <span
            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
              data.balanced
                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                : "bg-red-500/10 text-red-600 dark:text-red-400"
            }`}
          >
            {data.balanced ? "Balance" : "Tidak balance"}
          </span>
        ) : null}
      </div>

      {isPending ? (
        <SkeletonRows count={6} />
      ) : error ? (
        <QueryError onRetry={() => refetch()} />
      ) : !data || data.rows.length === 0 ? (
        <EmptyState title="Belum ada jurnal" description="Tidak ada saldo akun pada tanggal ini." />
      ) : (
        <ReportTable>
          <TableHeader>
            <TableRow>
              <TableHead>Kode</TableHead>
              <TableHead>Akun</TableHead>
              <TableHead>Jenis</TableHead>
              <TableHead className="text-right">Debit</TableHead>
              <TableHead className="text-right">Kredit</TableHead>
              <TableHead className="text-right">Saldo</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.rows.map((row) => (
              <TableRow key={row.accountId} className="hover:bg-muted/40">
                <TableCell className="font-mono text-xs">{row.accountCode}</TableCell>
                <TableCell className="text-sm font-medium">{row.accountName}</TableCell>
                <TableCell className="text-xs capitalize">
                  {row.accountType.replace(/_/g, " ")}
                </TableCell>
                <TableCell className="text-right text-sm tabular-nums">
                  {formatMoney(row.totalDebit)}
                </TableCell>
                <TableCell className="text-right text-sm tabular-nums">
                  {formatMoney(row.totalCredit)}
                </TableCell>
                <TableCell className="text-right text-sm font-medium tabular-nums">
                  {formatMoney(row.balance)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell colSpan={3} className="text-xs font-semibold uppercase tracking-wide">
                Total
              </TableCell>
              <TableCell className="text-right text-sm font-semibold tabular-nums">
                {formatMoney(data.grandTotalDebit)}
              </TableCell>
              <TableCell className="text-right text-sm font-semibold tabular-nums">
                {formatMoney(data.grandTotalCredit)}
              </TableCell>
              <TableCell />
            </TableRow>
          </TableFooter>
        </ReportTable>
      )}
    </div>
  );
}

function GeneralLedgerReport() {
  const [accountId, setAccountId] = useState<string>("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const accountsQuery = useQuery({
    queryKey: scopedKey(["/chart-of-accounts"]),
    queryFn: () => api.get<AccountOption[]>("/chart-of-accounts"),
  });

  const { data, isPending, error, refetch } = useQuery({
    queryKey: scopedKey(["reports", "general-ledger", accountId, from, to]),
    queryFn: () =>
      api.get<GeneralLedger>(
        `/reports/general-ledger${toQueryString({ accountId, from, to })}`,
      ),
    enabled: Boolean(accountId),
  });

  const accounts = accountsQuery.data ?? [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-64">
          <Select value={accountId} onValueChange={setAccountId}>
            <SelectTrigger className="h-9 w-full">
              <SelectValue placeholder="Pilih akun" />
            </SelectTrigger>
            <SelectContent>
              {accounts.map((acc) => (
                <SelectItem key={acc.id} value={acc.id}>
                  {acc.accountCode} · {acc.accountName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-9 w-40" />
        <span className="text-xs text-muted-foreground">s/d</span>
        <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-9 w-40" />
      </div>

      {!accountId ? (
        <EmptyState title="Pilih akun" description="Pilih akun untuk melihat buku besar." />
      ) : isPending ? (
        <SkeletonRows count={6} />
      ) : error ? (
        <QueryError onRetry={() => refetch()} />
      ) : !data || data.rows.length === 0 ? (
        <EmptyState title="Belum ada mutasi" description="Tidak ada jurnal pada akun dan periode ini." />
      ) : (
        <ReportTable>
          <TableHeader>
            <TableRow>
              <TableHead>No. Jurnal</TableHead>
              <TableHead>Tanggal</TableHead>
              <TableHead>Keterangan</TableHead>
              <TableHead className="text-right">Debit</TableHead>
              <TableHead className="text-right">Kredit</TableHead>
              <TableHead className="text-right">Saldo</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.rows.map((row, i) => (
              <TableRow key={`${row.journalNumber}-${i}`} className="hover:bg-muted/40">
                <TableCell className="font-mono text-xs">{row.journalNumber}</TableCell>
                <TableCell className="text-xs">{formatDate(row.journalDate)}</TableCell>
                <TableCell className="text-sm">{row.description}</TableCell>
                <TableCell className="text-right text-sm tabular-nums">
                  {formatMoney(row.debit)}
                </TableCell>
                <TableCell className="text-right text-sm tabular-nums">
                  {formatMoney(row.credit)}
                </TableCell>
                <TableCell className="text-right text-sm font-medium tabular-nums">
                  {formatMoney(row.balance)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </ReportTable>
      )}
    </div>
  );
}

export default function ReportsClient() {
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canRead = hasPermission("reports:read");

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Laporan"
        title="Laporan"
        description="Ringkasan keuangan dan operasional perusahaan aktif."
      />

      {!canRead ? (
        <EmptyState
          title="Akses ditolak"
          description="Anda tidak memiliki izin untuk melihat laporan."
        />
      ) : (
        <Tabs defaultValue="receivables" className="flex flex-col gap-4">
          <TabsList variant="line" className="w-full justify-start gap-4 border-b border-black/5 dark:border-white/[0.08]">
            <TabsTrigger value="receivables">Piutang</TabsTrigger>
            <TabsTrigger value="payables">Hutang</TabsTrigger>
            <TabsTrigger value="trial-balance">Neraca Saldo</TabsTrigger>
            <TabsTrigger value="general-ledger">Buku Besar</TabsTrigger>
          </TabsList>

          <TabsContent value="receivables">
            <ReceivablesReport />
          </TabsContent>
          <TabsContent value="payables">
            <PayablesReport />
          </TabsContent>
          <TabsContent value="trial-balance">
            <TrialBalanceReport />
          </TabsContent>
          <TabsContent value="general-ledger">
            <GeneralLedgerReport />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
