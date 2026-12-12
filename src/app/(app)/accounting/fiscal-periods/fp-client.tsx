"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { DotsThreeVertical, LockOpen, Lock } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { useAuthStore } from "@/stores/auth";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import { formatDate } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState, LoadError, SkeletonRows } from "@/components/loading-state";
import { PaginationControls } from "@/components/pagination-controls";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type FpRow = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: string;
};

export default function FiscalPeriodsClient() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("fiscal_periods:create");
  const canUpdate = hasPermission("fiscal_periods:update");

  const [page, setPage] = useState(1);
  const [confirm, setConfirm] = useState<{ id: string; action: "close" | "open"; label: string; desc: string } | null>(null);

  const { rows, meta, isPending, error, refetch } = usePaginatedList<FpRow>({
    path: "/fiscal-periods",
    params: { page, limit: 20, sort: "startDate:desc" },
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/fiscal-periods"]) });
  }

  const actionMut = useMutation({
    mutationFn: ({ id, action }: { id: string; action: string }) =>
      api.post(`/fiscal-periods/${id}/${action}`),
    onSuccess: () => {
      toast.success("Periode diperbarui");
      invalidate();
      setConfirm(null);
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal memperbarui periode");
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Akuntansi"
        title="Periode Fiskal"
        description="Kelola periode akuntansi. Periode tertutup tidak bisa menerima jurnal baru."
        actions={
          canCreate ? (
            <Button size="sm" onClick={() => router.push("/accounting/fiscal-periods/new")} className="rounded-full active:scale-[0.98]">
              Tambah Periode
            </Button>
          ) : null
        }
      />

      <div className="flex flex-col gap-4">
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama</TableHead>
                <TableHead>Mulai</TableHead>
                <TableHead>Berakhir</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-9 text-right" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending ? (
                <TableRow><TableCell colSpan={5}><SkeletonRows count={4} /></TableCell></TableRow>
              ) : error ? (
                <TableRow><TableCell colSpan={5}><LoadError onRetry={() => refetch()} /></TableCell></TableRow>
              ) : rows.length === 0 ? (
                <TableRow><TableCell colSpan={5}><EmptyState title="Belum ada periode" description="Tambah periode fiskal untuk mulai mencatat jurnal." /></TableCell></TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.id} className="transition-colors hover:bg-muted/40">
                    <TableCell className="font-medium">{row.name}</TableCell>
                    <TableCell className="text-xs">{formatDate(row.startDate)}</TableCell>
                    <TableCell className="text-xs">{formatDate(row.endDate)}</TableCell>
                    <TableCell><StatusBadge status={row.status} /></TableCell>
                    <TableCell className="text-right">
                      {["open","closed"].includes(row.status) && canUpdate && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="size-8"><DotsThreeVertical className="size-4" weight="light" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
                            {row.status === "open" && (
                              <DropdownMenuItem onSelect={() => setConfirm({ id: row.id, action: "close", label: "Tutup Periode", desc: "Periode tertutup tidak bisa menerima jurnal baru." })} className="gap-2">
                                <Lock className="size-3.5" weight="light" /> Tutup
                              </DropdownMenuItem>
                            )}
                            {row.status === "closed" && (
                              <DropdownMenuItem onSelect={() => setConfirm({ id: row.id, action: "open", label: "Buka Periode", desc: "Periode dibuka kembali untuk jurnal." })} className="gap-2">
                                <LockOpen className="size-3.5" weight="light" /> Buka
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <PaginationControls meta={meta} page={page} onPageChange={setPage} />
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(confirm)}
        onOpenChange={(o) => { if (!o) setConfirm(null); }}
        title={confirm?.label ?? ""}
        description={confirm?.desc ?? ""}
        confirmLabel={confirm?.label ?? ""}
        onConfirm={() => { if (confirm) actionMut.mutate({ id: confirm.id, action: confirm.action }); }}
        loading={actionMut.isPending}
        variant="default"
      />
    </div>
  );
}
