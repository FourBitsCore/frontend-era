"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { FormDialog } from "@/components/form-dialog";
import { StatusBadge } from "@/components/status-badge";
import { LoadingState } from "@/components/loading-state";
import { formatQuantity, formatDate } from "@/lib/format";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface ItemLine {
  id: string;
  variant: { id: string; sku: string; variantName: string };
  quantity: string;
  notes?: string;
}

interface RequestDetailData {
  id: string;
  requestNumber: string;
  branch?: { id: string; name: string };
  requestDate: string;
  status: string;
  items: ItemLine[];
}

export default function RequestDetail({
  open,
  onOpenChange,
  id,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  id: string;
}) {
  const query = useQuery({
    queryKey: [...scopedKey(["/purchase-requests", id])],
    queryFn: () => api.get<RequestDetailData>(`/purchase-requests/${id}`),
    enabled: open,
  });

  const data = query.data;

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={data?.requestNumber ?? "Detail Request"}
      description="Ringkasan purchase request."
      className="max-w-3xl"
    >
      {query.isPending ? (
        <LoadingState label="Memuat detail…" />
      ) : !data ? (
        <p className="py-10 text-center text-sm text-muted-foreground">Gagal memuat detail.</p>
      ) : (
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Cabang</span>
              <span className="font-medium">{data.branch?.name ?? "—"}</span>
            </div>
            <div className="flex flex-col items-end gap-1">
              <StatusBadge status={data.status} />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Tanggal</span>
              <span>{formatDate(data.requestDate)}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Total Item</span>
              <span>{data.items.length}</span>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-black/5 dark:border-white/[0.08]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-[11px] uppercase tracking-wide">Varian</TableHead>
                  <TableHead className="text-right text-[11px] uppercase tracking-wide">Qty</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide">Catatan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="text-sm font-medium">
                      {item.variant.variantName}
                      <span className="ml-2 font-mono text-xs text-muted-foreground">{item.variant.sku}</span>
                    </TableCell>
                    <TableCell className="text-right text-xs tabular-nums">{formatQuantity(item.quantity)}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{item.notes ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </FormDialog>
  );
}
