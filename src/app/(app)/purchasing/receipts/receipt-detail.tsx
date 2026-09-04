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
  unitCost: string;
}

interface ReceiptDetailData {
  id: string;
  receiptNumber: string;
  purchaseOrder?: { id: string; orderNumber: string };
  warehouse: { id: string; name: string; code: string };
  receiptDate: string;
  status: string;
  items: ItemLine[];
}

export default function ReceiptDetail({
  open,
  onOpenChange,
  id,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  id: string;
}) {
  const query = useQuery({
    queryKey: [...scopedKey(["/goods-receipts", id])],
    queryFn: () => api.get<ReceiptDetailData>(`/goods-receipts/${id}`),
    enabled: open,
  });

  const data = query.data;

  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={data?.receiptNumber ?? "Detail Receipt"} description="Ringkasan Goods Receipt." className="max-w-3xl">
      {query.isPending ? (
        <LoadingState label="Memuat detail…" />
      ) : !data ? (
        <p className="py-10 text-center text-sm text-muted-foreground">Gagal memuat detail.</p>
      ) : (
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">PO</span>
              <span className="font-mono text-xs">{data.purchaseOrder?.orderNumber ?? "—"}</span>
            </div>
            <div className="flex flex-col items-end gap-1">
              <StatusBadge status={data.status} />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Gudang</span>
              <span className="font-medium">{data.warehouse.name}</span>
              <span className="font-mono text-xs text-muted-foreground">{data.warehouse.code}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Tanggal</span>
              <span>{formatDate(data.receiptDate)}</span>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-black/5 dark:border-white/[0.08]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-[11px] uppercase tracking-wide">Varian</TableHead>
                  <TableHead className="text-right text-[11px] uppercase tracking-wide">Qty</TableHead>
                  <TableHead className="text-right text-[11px] uppercase tracking-wide">Unit Cost</TableHead>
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
                    <TableCell className="text-right text-xs tabular-nums">{formatQuantity(item.unitCost)}</TableCell>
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
