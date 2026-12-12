"use client";

import { useEntityRecord } from "@/hooks/use-entity-record";
import { FormDialog } from "@/components/form-dialog";
import { LoadError } from "@/components/loading-state";
import { StatusBadge } from "@/components/status-badge";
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
  variant: { id: string; sku: string; variantName: string } | null;
  quantity: string;
  unitPrice: string;
  discountAmount: string;
  lineTotal: string;
}

interface OrderDetailData {
  id: string;
  orderNumber: string;
  customer: { id: string; name: string; code: string } | null;
  branch?: { id: string; name: string } | null;
  quotation?: { id: string; quotationNumber: string } | null;
  orderDate: string;
  notes?: string | null;
  status: string;
  items: ItemLine[];
  subtotal: string;
  discountAmount: string;
  taxAmount: string;
  totalAmount: string;
}

export default function OrderDetail({
  id,
  onClose,
}: {
  id: string;
  onClose: () => void;
}) {
  const { data, isPending, error } = useEntityRecord<OrderDetailData>(
    "/sales-orders",
    id,
  );

  return (
    <FormDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={data?.orderNumber ?? "Detail Sales Order"}
      description="Ringkasan pesanan dan perhitungan total."
      className="max-w-3xl w-[calc(100vw-1.5rem)]"
    >
      {isPending ? (
        <div className="py-10 text-center text-sm text-muted-foreground">Memuat detail…</div>
      ) : error || !data ? (
        <LoadError description="Gagal memuat detail sales order." />
      ) : (
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Pelanggan</span>
              <span className="font-medium">{data.customer?.name ?? "—"}</span>
              <span className="font-mono text-xs text-muted-foreground">{data.customer?.code ?? ""}</span>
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

          <div className="overflow-hidden rounded-xl border border-border dark:border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Varian</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Harga</TableHead>
                  <TableHead className="text-right">Diskon</TableHead>
                  <TableHead className="text-right">Subtotal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="text-sm font-medium">
                      {item.variant?.variantName ?? "—"}
                      <span className="ml-2 font-mono text-xs text-muted-foreground">{item.variant?.sku ?? ""}</span>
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
                      {formatMoney(item.lineTotal)}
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
              <span className="tabular-nums">{formatMoney(data.discountAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Pajak</span>
              <span className="tabular-nums">{formatMoney(data.taxAmount)}</span>
            </div>
            <div className="mt-1 flex justify-between border-t border-border pt-2 dark:border-border">
              <span className="font-medium">Total</span>
              <span className="font-semibold tabular-nums">{formatMoney(data.totalAmount)}</span>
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
