"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { DotsThreeVertical, Eye } from "@phosphor-icons/react";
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
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type OpnameRow = {
  id: string;
  opnameNumber: string;
  warehouse: { name: string };
  opnameDate: string;
  status: string;
};

export default function OpnamesClient() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("stock_opnames:create");
  const canApprove = hasPermission("stock_opnames:approve");

  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<string>("");
  const [confirm, setConfirm] = useState<{ id: string; action: "approve" | "cancel"; label: string; desc: string } | null>(null);

  const { rows, meta, isPending, error, refetch } = usePaginatedList<OpnameRow>({
    path: "/stock-opnames",
    params: { page, limit: 20, status: status || undefined, sort: "createdAt:desc" },
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/stock-opnames"]) });
  }

  const actionMut = useMutation({
    mutationFn: ({ id, action }: { id: string; action: string }) =>
      api.post(`/stock-opnames/${id}/${action}`),
    onSuccess: () => {
      toast.success("Opname diperbarui");
      invalidate();
      setConfirm(null);
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal memperbarui opname");
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Inventori"
        title="Opname Stok"
        description="Stock count — bandingkan stok sistem vs aktual, lalu terapkan perbedaannya."
        actions={
          canCreate ? (
            <Button size="sm" onClick={() => router.push("/inventory/opnames/new")} className="rounded-full active:scale-[0.98]">
              Buat Opname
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
              {["draft","counted","approved","cancelled"].map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nomor</TableHead>
                <TableHead>Gudang</TableHead>
                <TableHead>Tanggal</TableHead>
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
                <TableRow><TableCell colSpan={5}><EmptyState title="Tidak ada opname" /></TableCell></TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.id} className="transition-colors hover:bg-muted/40">
                    <TableCell className="font-mono text-xs font-medium">{row.opnameNumber}</TableCell>
                    <TableCell className="text-sm">{row.warehouse.name}</TableCell>
                    <TableCell className="text-xs">{formatDate(row.opnameDate)}</TableCell>
                    <TableCell><StatusBadge status={row.status} /></TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-8"><DotsThreeVertical className="size-4" weight="light" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          <DropdownMenuItem onSelect={() => router.push(`/inventory/opnames/${row.id}`)} className="gap-2">
                            <Eye className="size-3.5" weight="light" />
                            Detail
                          </DropdownMenuItem>
                          {row.status === "counted" && canApprove && (
                            <DropdownMenuItem onSelect={() => setConfirm({ id: row.id, action: "approve", label: "Setujui", desc: "Perbedaan stok akan diterapkan permanen." })} className="gap-2">
                              Setujui & Terapkan
                            </DropdownMenuItem>
                          )}
                          {["draft","counted"].includes(row.status) && canCreate && (
                            <DropdownMenuItem onSelect={() => setConfirm({ id: row.id, action: "cancel", label: "Batalkan", desc: "Opname akan dibatalkan." })} className="gap-2 text-destructive focus:text-destructive">
                              Batalkan
                            </DropdownMenuItem>
                          )}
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

      <ConfirmDialog
        open={Boolean(confirm)}
        onOpenChange={(o) => { if (!o) setConfirm(null); }}
        title={confirm?.label ?? ""}
        description={confirm?.desc ?? ""}
        confirmLabel={confirm?.label ?? ""}
        onConfirm={() => { if (confirm) actionMut.mutate({ id: confirm.id, action: confirm.action }); }}
        loading={actionMut.isPending}
        variant={confirm?.action === "cancel" ? "destructive" : "default"}
      />
    </div>
  );
}