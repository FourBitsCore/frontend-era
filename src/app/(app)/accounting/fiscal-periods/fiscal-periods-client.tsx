"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DotsThreeVertical, Plus, LockSimple, LockSimpleOpen } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { useAuthStore } from "@/stores/auth";
import { formatDate } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState, SkeletonRows } from "@/components/loading-state";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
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
import PeriodFormDialog from "./period-form";

type PeriodRow = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: string;
  createdAt: string;
};

export default function FiscalPeriodsClient() {
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("fiscal_periods:create");
  const canUpdate = hasPermission("fiscal_periods:update");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<PeriodRow | null>(null);
  const [confirmAction, setConfirmAction] = useState<"close" | "open">("close");

  const { data: periods, isPending, error, refetch } = useQuery({
    queryKey: scopedKey(["/fiscal-periods"]),
    queryFn: () => api.get<PeriodRow[]>("/fiscal-periods"),
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/fiscal-periods"]) });
  }

  const transitionMut = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "close" | "open" }) =>
      api.post(`/fiscal-periods/${id}/${action}`),
    onSuccess: () => {
      toast.success(confirmAction === "close" ? "Periode ditutup" : "Periode dibuka");
      invalidate();
      setConfirmOpen(false);
      setConfirmTarget(null);
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal mengubah status periode");
    },
  });

  function handleTransition(row: PeriodRow, action: "close" | "open") {
    setConfirmTarget(row);
    setConfirmAction(action);
    setConfirmOpen(true);
  }

  function onSaved() {
    invalidate();
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Akuntansi"
        title="Periode Fiskal"
        description="Kelola periode fiskal perusahaan. Periode tertutup tidak dapat menerima posting jurnal."
        actions={
          canCreate ? (
            <Button
              size="sm"
              className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
              onClick={() => setDialogOpen(true)}
            >
              <Plus className="mr-1 size-3.5" weight="light" />
              Tambah periode
            </Button>
          ) : null
        }
      />

      <div className="overflow-hidden rounded-xl border border-black/5 bg-card dark:border-white/[0.08]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-[11px] uppercase tracking-wide">Nama</TableHead>
              <TableHead className="text-[11px] uppercase tracking-wide">Tanggal Mulai</TableHead>
              <TableHead className="text-[11px] uppercase tracking-wide">Tanggal Akhir</TableHead>
              <TableHead className="text-[11px] uppercase tracking-wide">Status</TableHead>
              <TableHead className="w-9 text-right" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending ? (
              <TableRow>
                <TableCell colSpan={5}>
                  <SkeletonRows count={4} />
                </TableCell>
              </TableRow>
            ) : error ? (
              <TableRow>
                <TableCell colSpan={5}>
                  <div className="flex flex-col items-center gap-2 py-10 text-sm text-muted-foreground">
                    <span>Gagal memuat data periode fiskal.</span>
                    <Button size="sm" variant="outline" onClick={() => refetch()}>
                      Muat ulang
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ) : !periods || periods.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5}>
                  <EmptyState
                    title="Belum ada periode"
                    description="Tambah periode fiskal pertama untuk mulai mencatat transaksi."
                  />
                </TableCell>
              </TableRow>
            ) : (
              periods.map((row) => (
                <TableRow
                  key={row.id}
                  className="transition-colors duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-muted/40"
                >
                  <TableCell className="text-sm font-medium">{row.name}</TableCell>
                  <TableCell className="text-xs tabular-nums">{formatDate(row.startDate)}</TableCell>
                  <TableCell className="text-xs tabular-nums">{formatDate(row.endDate)}</TableCell>
                  <TableCell>
                    <StatusBadge status={row.status} />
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
                          {row.status === "open" ? (
                            <DropdownMenuItem
                              onSelect={() => handleTransition(row, "close")}
                              className="gap-2"
                            >
                              <LockSimple className="size-3.5" weight="light" />
                              Tutup periode
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem
                              onSelect={() => handleTransition(row, "open")}
                              className="gap-2"
                            >
                              <LockSimpleOpen className="size-3.5" weight="light" />
                              Buka periode
                            </DropdownMenuItem>
                          )}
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

      <PeriodFormDialog open={dialogOpen} onOpenChange={setDialogOpen} onSaved={onSaved} />

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={confirmAction === "close" ? "Tutup Periode" : "Buka Periode"}
        description={
          confirmAction === "close"
            ? `Yakin ingin menutup periode "${confirmTarget?.name ?? ""}"? Periode tertutup tidak dapat menerima posting jurnal.`
            : `Yakin ingin membuka kembali periode "${confirmTarget?.name ?? ""}"?`
        }
        confirmLabel={confirmAction === "close" ? "Tutup" : "Buka"}
        onConfirm={() => {
          if (confirmTarget) transitionMut.mutate({ id: confirmTarget.id, action: confirmAction });
        }}
        loading={transitionMut.isPending}
        variant="destructive"
      />
    </div>
  );
}
