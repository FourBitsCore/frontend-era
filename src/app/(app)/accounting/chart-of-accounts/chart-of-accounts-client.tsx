"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { DotsThreeVertical, PencilSimple, Plus } from "@phosphor-icons/react";
import { api } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { useAuthStore } from "@/stores/auth";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState, SkeletonRows } from "@/components/loading-state";
import { Button } from "@/components/ui/button";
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
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import AccountFormDialog from "./account-form";

type AccountRow = {
  id: string;
  accountCode: string;
  accountName: string;
  accountType: string;
  parentId: string | null;
  parentName: string | null;
  isHeader: boolean;
  isActive: boolean;
};

type AccountOption = { id: string; accountCode: string; accountName: string; isHeader: boolean };

const ACCOUNT_TYPES = [
  { value: "asset", label: "Asset" },
  { value: "liability", label: "Liability" },
  { value: "equity", label: "Equity" },
  { value: "revenue", label: "Revenue" },
  { value: "expense", label: "Expense" },
  { value: "cost_of_goods_sold", label: "COGS" },
];

export default function ChartOfAccountsClient() {
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("accounts:create");
  const canUpdate = hasPermission("accounts:update");

  const [typeFilter, setTypeFilter] = useState<string>("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<AccountRow | null>(null);

  const { data: accounts, isPending, error, refetch } = useQuery({
    queryKey: scopedKey(["/chart-of-accounts", typeFilter || "all"]),
    queryFn: () =>
      api.get<AccountRow[]>(
        `/chart-of-accounts${typeFilter ? `?type=${typeFilter}` : ""}`,
      ),
  });

  const { data: allAccounts } = useQuery({
    queryKey: scopedKey(["/chart-of-accounts"]),
    queryFn: () => api.get<AccountOption[]>("/chart-of-accounts"),
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/chart-of-accounts"]) });
  }

  function openCreate() {
    setEditTarget(null);
    setDialogOpen(true);
  }

  function openEdit(row: AccountRow) {
    setEditTarget(row);
    setDialogOpen(true);
  }

  function onSaved() {
    invalidate();
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Akuntansi"
        title="Daftar Akun"
        description="Struktur Chart of Accounts perusahaan aktif."
        actions={
          canCreate ? (
            <Button
              size="sm"
              className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
              onClick={openCreate}
            >
              <Plus className="mr-1 size-3.5" weight="light" />
              Tambah akun
            </Button>
          ) : null
        }
      />

      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="w-48">
            <Select
              value={typeFilter || "__all"}
              onValueChange={(v) => setTypeFilter(v === "__all" ? "" : v)}
            >
              <SelectTrigger className="h-9 w-full">
                <SelectValue placeholder="Jenis akun" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all">Semua jenis</SelectItem>
                {ACCOUNT_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-black/5 bg-card dark:border-white/[0.08]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[11px] uppercase tracking-wide">Kode</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Nama</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Jenis</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Header</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Status</TableHead>
                <TableHead className="w-9 text-right" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending ? (
                <TableRow>
                  <TableCell colSpan={6}>
                    <SkeletonRows count={5} />
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={6}>
                    <div className="flex flex-col items-center gap-2 py-10 text-sm text-muted-foreground">
                      <span>Gagal memuat data akun.</span>
                      <Button size="sm" variant="outline" onClick={() => refetch()}>
                        Muat ulang
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : !accounts || accounts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6}>
                    <EmptyState
                      title="Belum ada akun"
                      description="Tambah akun pertama untuk memulai pencatatan."
                    />
                  </TableCell>
                </TableRow>
              ) : (
                accounts.map((row) => (
                  <TableRow
                    key={row.id}
                    className="transition-colors duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-muted/40"
                  >
                    <TableCell className="font-mono text-xs font-medium tabular-nums">
                      {row.accountCode}
                    </TableCell>
                    <TableCell className="text-sm font-medium">
                      {row.accountName}
                      {row.parentName ? (
                        <span className="ml-2 text-xs text-muted-foreground">
                          / {row.parentName}
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-xs capitalize">
                      {row.accountType.replace(/_/g, " ")}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={row.isHeader ? "draft" : "posted"} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={row.isActive ? "active" : "inactive"} />
                    </TableCell>
                    <TableCell className="text-right">
                      {canUpdate ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="size-8">
                              <DotsThreeVertical className="size-4" weight="light" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40">
                            <DropdownMenuItem onSelect={() => openEdit(row)} className="gap-2">
                              <PencilSimple className="size-3.5" weight="light" />
                              Edit
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <AccountFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        target={editTarget}
        parentAccounts={allAccounts?.filter((a) => a.isHeader) ?? []}
        onSaved={onSaved}
      />
    </div>
  );
}
