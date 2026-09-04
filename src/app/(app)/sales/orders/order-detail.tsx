"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { FormDialog } from "@/components/form-dialog";
import { StatusBadge } from "@/components/status-badge";
import { LoadingState } from "@/components/loading-state";
import { formatMoney, formatQuantity, formatDate } from "@/lib/format";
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
  unitPrice: string;
  discountAmount: string;
  tax?: { code: string; rate: string };
  subtotal: string;
}

interface OrderDetailData {
  id: string;
  orderNumber: string;
  customer: { id: string; name: string; code: string };
  branch?: { id: string; name: string };
  quotation?: { id: string; quotationNumber: string };
  orderDate: string;
  notes?: string;
  status: string;
  items: ItemLine[];
  subtotal: string;
  discountTotal: string;
  taxTotal: string;
  total: string;
}

export default function OrderDetail({
  open,
  onOpenChange,
  id,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  id: string;
}) {
  const query = useQuery({
    queryKey: [...scopedKey(["/sales-orders", id])],
    queryFn: () => api.get<OrderDetailData>(`/sales-orders/${id}`),
    enabled: open,
  });

  const data = query.data;

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={data?.orderNumber ?? "Detail Sales Order"}
      description="Ringkasan pesanan dan perhitungan total."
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
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Pelanggan</span>
              <span className="font-medium">{data.customer.name}</span>
              <span className="font-mono text-xs text-muted-foreground">{data.customer.code}</span>
            </div>
            <div className="flex flex-col items-end gap-1">
              <StatusBadge status={data.status} />
              {data.branch ? (
                <span className="text-xs text-muted-foreground">{data.branch.name}</span>
              ) : null}
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Tanggal</span>
              <span>{formatDate(data.orderDate)}</span>
            </div>
            {data.quotation ? (
              <div className="flex flex-col items-end gap-1">
                <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Quotation</span>
                <span className="font-mono text-xs">{data.quotation.quotationNumber}</span>
              </div>
            ) : null}
          </div>

          <div className="overflow-hidden rounded-xl border border-black/5 dark:border-white/[0.08]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-[11px] uppercase tracking-wide">Varian</TableHead>
                  <TableHead className="text-right text-[11px] uppercase tracking-wide">Qty</TableHead>
                  <TableHead className="text-right text-[11px] uppercase tracking-wide">Harga</TableHead>
                  <TableHead className="text-right text-[11px] uppercase tracking-wide">Diskon</TableHead>
                  <TableHead className="text-right text-[11px] uppercase tracking-wide">Subtotal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="text-sm font-medium">
                      {item.variant.variantName}
                      <span className="ml-2 font-mono text-xs text-muted-foreground">{item.variant.sku}</span>
                    </TableCell>
                    <TableCell className="text-right text-xs tabular-nums">
                      {formatQuantity(item.quantity)}
                    </TableCell>
                    <TableCell className="text-right text-xs tabular-nums">
                      {formatMoney(item.unitPrice)}
                    </TableCell>
                    <TableCell className="text-right text-xs tabular-nums">
                      {formatMoney(item.discountAmount)}
                    </TableCell>
                    <TableCell className="text-right text-xs font-medium tabular-nums">
                      {formatMoney(item.subtotal)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex flex-col gap-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="tabular-nums">{formatMoney(data.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Diskon</span>
              <span className="tabular-nums">{formatMoney(data.discountTotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Pajak</span>
              <span className="tabular-nums">{formatMoney(data.taxTotal)}</span>
            </div>
            <div className="mt-1 flex justify-between border-t border-black/5 pt-2 dark:border-white/[0.08]">
              <span className="font-medium">Total</span>
              <span className="font-semibold tabular-nums">{formatMoney(data.total)}</span>
            </div>
          </div>

          {data.notes ? (
            <div className="flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Catatan</span>
              <p className="text-sm text-muted-foreground">{data.notes}</p>
            </div>
          ) : null}
        </div>
      )}
    </FormDialog>
  );
}
