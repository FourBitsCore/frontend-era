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

type TransferRow = {
  id: string;
  transferNumber: string;
  fromWarehouse: { code: string; name: string };
  toWarehouse: { code: string; name: string };
  transferDate: string;
  status: string;
  notes: string | null;
};

type TransitionAction = {
  label: string;
  endpoint: string;
  confirmTitle: string;
  confirmDesc: string;
  validStatus: string[];
  permission: string;
};

const TRANSITIONS: TransitionAction[] = [
  {
    label: "Setujui",
    endpoint: "approve",
    confirmTitle: "Setujui transfer?",
    confirmDesc: "Transfer akan berubah ke status Disetujui.",
    validStatus: ["draft"],
    permission: "stock_transfers:approve",
  },
  {
    label: "Kirim",
    endpoint: "ship",
    confirmTitle: "Kirim barang?",
    confirmDesc: "Stok akan keluar dari gudang asal.",
    validStatus: ["approved"],
    permission: "stock_transfers:create",
  },
  {
    label: "Selesaikan",
    endpoint: "complete",
    confirmTitle: "Selesaikan transfer?",
    confirmDesc: "Stok akan masuk ke gudang tujuan.",
    validStatus: ["in_transit"],
    permission: "stock_transfers:create",
  },
  {
    label: "Batalkan",
    endpoint: "cancel",
    confirmTitle: "Batalkan transfer?",
    confirmDesc: "Transfer akan dibatalkan dan tidak bisa dibalik.",
    validStatus: ["draft", "approved"],
    permission: "stock_transfers:create",
  },
];

export default function TransfersClient() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("stock_transfers:create");

  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<string>("");
  const [confirmAction, setConfirmAction] = useState<{ action: TransitionAction; row: TransferRow } | null>(null);

  const { rows, meta, isPending, error, refetch } = usePaginatedList<TransferRow>({
    path: "/stock-transfers",
    params: { page, limit: 20, status: status || undefined, sort: "createdAt:desc" },
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/stock-transfers"]) });
  }

  const transitionMut = useMutation({
    mutationFn: ({ id, endpoint }: { id: string; endpoint: string }) =>
      api.post(`/stock-transfers/${id}/${endpoint}`),
    onSuccess: () => {
      toast.success("Status transfer diperbarui");
      invalidate();
      setConfirmAction(null);
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal mengubah status");
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Inventori"
        title="Transfer Stok"
        description="Pindahkan stok antargudang. Draft → Disetujui → Dalam Perjalanan → Selesai."
        actions={
          canCreate ? (
            <Button size="sm" onClick={() => router.push("/inventory/transfers/new")} className="rounded-full active:scale-[0.98]">
              Buat Transfer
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
              {["draft","approved","in_transit","completed","cancelled"].map((s) => (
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
                <TableHead>Dari Gudang</TableHead>
                <TableHead>Ke Gudang</TableHead>
                <TableHead>Tanggal</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-9 text-right" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending ? (
                <TableRow><TableCell colSpan={6}><SkeletonRows count={4} /></TableCell></TableRow>
              ) : error ? (
                <TableRow><TableCell colSpan={6}><LoadError onRetry={() => refetch()} /></TableCell></TableRow>
              ) : rows.length === 0 ? (
                <TableRow><TableCell colSpan={6}><EmptyState title="Tidak ada transfer" description="Buat transfer stok pertama untuk memindahkan barang antargudang." /></TableCell></TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.id} className="transition-colors hover:bg-muted/40">
                    <TableCell className="font-mono text-xs font-medium">{row.transferNumber}</TableCell>
                    <TableCell className="text-sm">{row.fromWarehouse.name}</TableCell>
                    <TableCell className="text-sm">{row.toWarehouse.name}</TableCell>
                    <TableCell className="text-xs">{formatDate(row.transferDate)}</TableCell>
                    <TableCell><StatusBadge status={row.status} /></TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-8"><DotsThreeVertical className="size-4" weight="light" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40">
                          <DropdownMenuItem
                            onSelect={() => router.push(`/inventory/transfers/${row.id}`)}
                            className="gap-2"
                          >
                            <Eye className="size-3.5" weight="light" />
                            Detail
                          </DropdownMenuItem>
                          {TRANSITIONS.filter(
                            (t) => t.validStatus.includes(row.status) && hasPermission(t.permission)
                          ).map((action) => (
                            <DropdownMenuItem
                              key={action.endpoint}
                              onSelect={() => setConfirmAction({ action, row })}
                              className={action.endpoint === "cancel" ? "gap-2 text-destructive focus:text-destructive" : "gap-2"}
                            >
                              {action.label}
                            </DropdownMenuItem>
                          ))}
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
        open={Boolean(confirmAction)}
        onOpenChange={(o) => { if (!o) setConfirmAction(null); }}
        title={confirmAction?.action.confirmTitle ?? ""}
        description={confirmAction?.action.confirmDesc ?? ""}
        confirmLabel={confirmAction?.action.label ?? ""}
        onConfirm={() => {
          if (confirmAction) {
            transitionMut.mutate({ id: confirmAction.row.id, endpoint: confirmAction.action.endpoint });
          }
        }}
        loading={transitionMut.isPending}
        variant={confirmAction?.action.endpoint === "cancel" ? "destructive" : "default"}
      />
    </div>
  );
}