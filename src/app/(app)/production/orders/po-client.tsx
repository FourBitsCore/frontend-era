"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { DotsThreeVertical } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { useAuthStore } from "@/stores/auth";
import { usePaginatedList } from "@/hooks/use-paginated-list";
import { formatDate, formatQuantity } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState, SkeletonRows } from "@/components/loading-state";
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

type PoRow = {
  id: string;
  orderNumber: string;
  bom: { version: string; finishedVariant: { sku: string } };
  warehouse: { name: string };
  quantity: string;
  plannedDate: string;
  status: string;
};

export default function ProductionOrdersClient() {
  const queryClient = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canCreate = hasPermission("production_orders:create");
  const canUpdate = hasPermission("production_orders:update");

  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<string>("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirm, setConfirm] = useState<{ id: string; action: string; label: string; desc: string } | null>(null);

  const { rows, meta, isPending, error, refetch } = usePaginatedList<PoRow>({
    path: "/production-orders",
    params: { page, limit: 20, status: status || undefined, sort: "createdAt:desc" },
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: scopedKey(["/production-orders"]) });
  }

  const actionMut = useMutation({
    mutationFn: ({ id, action }: { id: string; action: string }) =>
      api.post(`/production-orders/${id}/${action}`),
    onSuccess: () => {
      toast.success("Production order diperbarui");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/production-orders"]) });
      setConfirm(null);
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal memperbarui");
    },
  });

  const TRANSITIONS = [
    { label: "Rencanakan", action: "plan", valid: ["draft"], perm: "production_orders:update" },
    { label: "Konsumsi", action: "consume", valid: ["planned"], perm: "production_orders:update" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Produksi"
        title="Production Order"
        description="Order produksi — merencanakan hingga menyelesaikan."
        actions={
          canCreate ? (
            <Button size="sm" onClick={() => {}} className="rounded-full active:scale-[0.98]">
              Buat Production Order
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
              {["draft","planned","completed","cancelled"].map((s) => (<SelectItem key={s} value={s}>{s}</SelectItem>))}
            </SelectContent>
          </Select>
        </div>

        <div className="overflow-hidden rounded-xl border border-black/5 bg-card dark:border-white/[0.08]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[11px] uppercase tracking-wide">Nomor</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">BOM</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Gudang</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Qty</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Tanggal Rencana</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wide">Status</TableHead>
                <TableHead className="w-9 text-right" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending ? (<TableRow><TableCell colSpan={7}><SkeletonRows count={4} /></TableCell></TableRow>) : error ? (
                <TableRow><TableCell colSpan={7}><div className="flex flex-col items-center gap-2 py-10 text-sm text-muted-foreground"><span>Gagal memuat.</span><Button size="sm" variant="outline" onClick={() => refetch()}>Muat ulang</Button></div></TableCell></TableRow>
              ) : rows.length === 0 ? (
                <TableRow><TableCell colSpan={7}><EmptyState title="Belum ada production order" /></TableCell></TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.id} className="transition-colors hover:bg-muted/40">
                    <TableCell className="font-mono text-xs font-medium">{row.orderNumber}</TableCell>
                    <TableCell className="text-xs">{row.bom.finishedVariant.sku} v{row.bom.version}</TableCell>
                    <TableCell className="text-sm">{row.warehouse.name}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatQuantity(row.quantity)}</TableCell>
                    <TableCell className="text-xs">{formatDate(row.plannedDate)}</TableCell>
                    <TableCell><StatusBadge status={row.status} /></TableCell>
                    <TableCell className="text-right">
                      {TRANSITIONS.filter(t => t.valid.includes(row.status) && hasPermission(t.perm)).map((action) => (
                        <DropdownMenu key={action.action}>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="size-8"><DotsThreeVertical className="size-4" weight="light" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuItem onSelect={() => setConfirm({ id: row.id, action: action.action, label: action.label, desc: action.label })} className="gap-2">{action.label}</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ))}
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