"use client";

import { useState } from "react";
import React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { DotsThreeVertical, Plus } from "@phosphor-icons/react";
import { api } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { useAuthStore } from "@/stores/auth";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/loading-state";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import CoaFormDialog from "./coa-form";

type CoaRow = {
  id: string;
  accountCode: string;
  accountName: string;
  accountType: string;
  parentId: string | null;
  isHeader: boolean;
  status: string;
  children?: CoaRow[];
};

export default function ChartOfAccountsClient() {
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("accounts:create");
  const canUpdate = hasPermission("accounts:update");

  const [typeFilter, setTypeFilter] = useState<string>("");
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: flatAccounts } = useQuery({
    queryKey: scopedKey(["/chart-of-accounts", "activeOnly=true"]),
    queryFn: () => api.get<CoaRow[]>("/chart-of-accounts?activeOnly=true"),
  });

  function buildTree(accounts: CoaRow[], parentId: string | null = null): CoaRow[] {
    return accounts
      .filter((a) => a.parentId === parentId)
      .map((a) => ({ ...a, children: buildTree(accounts, a.id) }));
  }

  const tree = flatAccounts ? buildTree(flatAccounts) : [];

  function renderAccount(account: CoaRow, depth = 0): React.ReactElement {
    return (
      <TableRow key={account.id} className="transition-colors hover:bg-muted/40" style={{ paddingLeft: `${depth * 1.5}rem` }}>
        <TableCell className="max-w-48 truncate">
          <span className="font-mono text-xs font-medium">{account.accountCode}</span>
          <div className="text-sm font-medium">{account.accountName}</div>
        </TableCell>
        <TableCell className="text-xs uppercase text-muted-foreground">{account.accountType}</TableCell>
        <TableCell className="text-xs text-muted-foreground">
          {account.isHeader ? "Header" : "Detail"}
        </TableCell>
        <TableCell><StatusBadge status={account.status} /></TableCell>
        <TableCell className="text-right">
          {canUpdate && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="size-8"><DotsThreeVertical className="size-4" weight="light" /></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuItem onSelect={() => { setDialogOpen(true); }} className="gap-2"><Plus className="size-3.5" weight="light" />Tambah anak</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </TableCell>
      </TableRow>
    );
  }

  function renderTree(accounts: CoaRow[]) {
    return accounts.map((acc) => (
      <React.Fragment key={acc.id}>
        {renderAccount(acc)}
        {acc.children && acc.children.length > 0 && renderTree(acc.children)}
      </React.Fragment>
    ));
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Akuntansi"
        title="Chart of Accounts"
        description="Pohon akun perkiraan. Gunakan header untuk pengelompokan."
        actions={
          canCreate ? (
            <Button size="sm" onClick={() => setDialogOpen(true)} className="rounded-full active:scale-[0.98]">
              Tambah Akun
            </Button>
          ) : null
        }
      />

      <div className="w-full sm:w-48 mb-4">
        <Select value={typeFilter || "__all"} onValueChange={(v) => setTypeFilter(v === "__all" ? "" : v)}>
          <SelectTrigger className="h-9 w-full"><SelectValue placeholder="Filter tipe akun" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__all">Semua tipe</SelectItem>
            {["asset","liability","equity","revenue","expense","cost_of_goods_sold"].map((t) => (
              <SelectItem key={t} value={t}>{t.replace('_',' ').replace(/\b\w/g, c => c.toUpperCase())}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-hidden rounded-xl border border-black/5 bg-card dark:border-white/[0.08]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-[11px] uppercase tracking-wide">Kode / Nama</TableHead>
              <TableHead className="text-[11px] uppercase tracking-wide">Tipe</TableHead>
              <TableHead className="text-[11px] uppercase tracking-wide">Jenis</TableHead>
              <TableHead className="text-[11px] uppercase tracking-wide">Status</TableHead>
              <TableHead className="w-9 text-right" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {tree.length === 0 ? (
              <TableRow><TableCell colSpan={5}><EmptyState title="Belum ada akun" /></TableCell></TableRow>
            ) : (
              renderTree(tree)
            )}
          </TableBody>
        </Table>
      </div>

      <CoaFormDialog open={dialogOpen} onOpenChange={setDialogOpen} onSaved={() => queryClient.invalidateQueries({ queryKey: scopedKey(["/chart-of-accounts"]) })} />
    </div>
  );
}