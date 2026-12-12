"use client";

import { useEntityRecord } from "@/hooks/use-entity-record";
import { FormDialog } from "@/components/form-dialog";
import { LoadError } from "@/components/loading-state";
import { StatusBadge } from "@/components/status-badge";
import { formatQuantity, formatDate } from "@/lib/format";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface DeliveryItem {
  id: string;
  variant: { id: string; sku: string; variantName: string } | null;
  quantity: string;
  batch?: { id: string; batchNumber: string } | null;
  serial?: { id: string; serialNumber: string } | null;
}

interface DeliveryDetailData {
  id: string;
  deliveryNumber: string;
  salesOrder: { id: string; orderNumber: string } | null;
  warehouse: { id: string; code: string; name: string } | null;
  deliveryDate: string;
  notes?: string | null;
  status: string;
  items: DeliveryItem[];
}

export default function DeliveryDetail({
  id,
  onClose,
}: {
  id: string;
  onClose: () => void;
}) {
  const { data, isPending, error } = useEntityRecord<DeliveryDetailData>(
    "/deliveries",
    id,
  );

  return (
    <FormDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={data?.deliveryNumber ?? "Pengiriman"}
      description={data?.salesOrder ? `Sales order ${data.salesOrder.orderNumber}` : undefined}
      className="max-w-2xl"
    >
      {isPending ? (
        <div className="py-10 text-center text-sm text-muted-foreground">Memuat detail…</div>
      ) : error || !data ? (
        <LoadError description="Gagal memuat detail pengiriman." />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <DetailField label="Gudang" value={data.warehouse?.name ?? "—"} />
            <DetailField label="Tanggal" value={formatDate(data.deliveryDate)} />
            <div className="flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Status</span>
              <StatusBadge status={data.status} />
            </div>
          </div>
          <div className="overflow-hidden rounded-lg border border-border dark:border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produk</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead>Batch</TableHead>
                  <TableHead>Serial</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <span className="text-xs font-medium">
                        {item.variant?.variantName ?? "—"}
                      </span>
                      <span className="ml-2 font-mono text-[10px] text-muted-foreground">
                        {item.variant?.sku ?? ""}
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-xs tabular-nums">
                      {formatQuantity(item.quantity)}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {item.batch?.batchNumber ?? "—"}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {item.serial?.serialNumber ?? "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {data.notes ? (
            <p className="text-xs text-muted-foreground">{data.notes}</p>
          ) : null}
        </div>
      )}
    </FormDialog>
  );
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</span>
      <span className="text-sm capitalize">{value}</span>
    </div>
  );
}
