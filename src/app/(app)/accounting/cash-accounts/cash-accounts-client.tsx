"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Building, Bank } from "@phosphor-icons/react";
import { useAuthStore } from "@/stores/auth";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import { PageHeader } from "@/components/page-header";
import { EmptyState, SkeletonRows } from "@/components/loading-state";
import { PaginationControls } from "@/components/pagination-controls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import CashAccountFormDialog from "./cash-account-form";
import { scopedKey } from "@/lib/query-keys";

export default function CashAccountsClient() {
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("cash_accounts:create");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 350);

  const [dialogOpen, setDialogOpen] = useState(false);

  const { rows, meta, isPending, error, refetch } = usePaginatedList<CashRow>({
    path: "/cash-accounts",
    params: {
      page,
      limit: 20,
      search: debouncedSearch || undefined,
      sort: "name:asc",
    },
  });

  function onSaved() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/cash-accounts"]) });
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Akuntansi"
        title="Kas"
        description="Daftar akun kas dan bank milik perusahaan untuk transaksi."
        actions={
          canCreate ? (
            <Button
              size="sm"
              className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
              onClick={() => setDialogOpen(true)}
            >
              <Plus className="mr-1 size-3.5" weight="light" />
              Tambah akun kas
            </Button>
          ) : null
        }
      />

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1">
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari kode atau nama…"
              className="h-9 text-sm"
            />
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-black/5 bg-card dark:border-white/[0.08]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[11px] uppercase tracking-wide">Kode</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Nama</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Akun COA</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Jenis</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending ? (
                <TableRow>
                  <TableCell colSpan={4}>
                    <SkeletonRows count={4} />
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={4}>
                    <div className="flex flex-col items-center gap-2 py-10 text-sm text-muted-foreground">
                      <span>Gagal memuat data akun kas.</span>
                      <Button size="sm" variant="outline" onClick={() => refetch()}>
                        Muat ulang
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4}>
                    <EmptyState
                      title="Belum ada akun kas"
                      description="Tambah akun kas atau bank untuk digunakan di transaksi."
                    />
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow
                    key={row.id}
                    className="transition-colors duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-muted/40"
                  >
                    <TableCell className="font-mono text-xs font-medium tabular-nums">
                      {row.code}
                    </TableCell>
                    <TableCell className="text-sm font-medium">{row.name}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {row.accountName ?? row.accountId}
                    </TableCell>
                    <TableCell className="flex items-center gap-1.5 text-xs capitalize text-muted-foreground">
                      {row.accountType === "bank" ? (
                        <Bank className="size-3.5" weight="light" />
                      ) : (
                        <Building className="size-3.5" weight="light" />
                      )}
                      {row.accountType}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <PaginationControls meta={meta} page={page} onPageChange={setPage} />
        </div>
      </div>

      <CashAccountFormDialog open={dialogOpen} onOpenChange={setDialogOpen} onSaved={onSaved} />
    </div>
  );
}

type CashRow = {
  id: string;
  accountId: string;
  accountName: string | null;
  code: string;
  name: string;
  accountType: string;
};