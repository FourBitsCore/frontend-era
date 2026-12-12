"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DotsThreeVertical, Eye, PencilSimple } from "@phosphor-icons/react";
import { useAuthStore } from "@/stores/auth";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import { formatMoney } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState, LoadError, SkeletonRows } from "@/components/loading-state";
import { PaginationControls } from "@/components/pagination-controls";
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

type WcRow = {
  id: string;
  code: string;
  name: string;
  hourlyCost: string;
  status: string;
};

export default function WorkCentersClient() {
  const router = useRouter();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("work_centers:create");
  const canUpdate = hasPermission("work_centers:update");

  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<string>("");

  const { rows, meta, isPending, error, refetch } = usePaginatedList<WcRow>({
    path: "/work-centers",
    params: { page, limit: 20, status: status || undefined, sort: "createdAt:desc" },
  });

  function openCreate() {
    router.push("/production/work-centers/new");
  }

  function openEdit(row: WcRow) {
    router.push(`/production/work-centers/${row.id}/edit`);
  }

  function openDetail(row: WcRow) {
    router.push(`/production/work-centers/${row.id}`);
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Produksi"
        title="Work Center"
        description="Pusat biaya produksi dengan biaya per jam."
        actions={
          canCreate ? (
            <Button size="sm" onClick={openCreate} className="rounded-full active:scale-[0.98]">
              Tambah Work Center
            </Button>
          ) : null
        }
      />

      <div className="flex flex-col gap-4">
        <div className="w-full sm:w-48">
          <Select value={status || "__all"} onValueChange={(v) => { setStatus(v === "__all" ? "" : v); setPage(1); }}>
            <SelectTrigger className="h-9 w-full"><SelectValue placeholder="Semua status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__all">Semua status</SelectItem>
              {["active","inactive"].map((s) => (<SelectItem key={s} value={s}>{s}</SelectItem>))}
            </SelectContent>
          </Select>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kode</TableHead>
                <TableHead>Nama</TableHead>
                <TableHead className="text-right">Biaya/Jam</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-9 text-right" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending ? (<TableRow><TableCell colSpan={5}><SkeletonRows count={4} /></TableCell></TableRow>) : error ? (
                <TableRow><TableCell colSpan={5}><LoadError onRetry={() => refetch()} description="Gagal memuat daftar work center." /></TableCell></TableRow>
              ) : rows.length === 0 ? (
                <TableRow><TableCell colSpan={5}><EmptyState title="Belum ada work center" /></TableCell></TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.id} className="transition-colors hover:bg-muted/40">
                    <TableCell className="font-mono text-xs font-medium">{row.code}</TableCell>
                    <TableCell className="font-medium">{row.name}</TableCell>
                    <TableCell className="text-right font-mono tabular-nums">{formatMoney(row.hourlyCost)}</TableCell>
                    <TableCell><StatusBadge status={row.status} /></TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-8"><DotsThreeVertical className="size-4" weight="light" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40">
                          <DropdownMenuItem onSelect={() => openDetail(row)} className="gap-2">
                            <Eye className="size-3.5" weight="light" />
                            Detail
                          </DropdownMenuItem>
                          {canUpdate ? (
                            <DropdownMenuItem onSelect={() => openEdit(row)} className="gap-2">
                              <PencilSimple className="size-3.5" weight="light" />
                              Edit
                            </DropdownMenuItem>
                          ) : null}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <PaginationControls meta={meta} page={page} onPageChange={setPage} />
        </div>
      </div>
    </div>
  );
}
