"use client";

import { useEntityRecord } from "@/hooks/use-entity-record";
import { formatDate, formatQuantity } from "@/lib/format";
import { FormDialog } from "@/components/form-dialog";
import { StatusBadge } from "@/components/status-badge";
import { LoadError } from "@/components/loading-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type TransferItem = {
  id: string;
  variant: {
    sku: string;
    variantName: string | null;
    product: { code: string; name: string } | null;
  };
  quantity: string;
};

type TransferDetail = {
  id: string;
  transferNumber: string;
  fromWarehouse: { code: string; name: string } | null;
  toWarehouse: { code: string; name: string } | null;
  transferDate: string;
  status: string;
  notes: string | null;
  items: TransferItem[];
};

export default function TransferDetailDialog({
  id,
  onClose,
}: {
  id: string;
  onClose: () => void;
}) {
  const { data, isPending, error } = useEntityRecord<TransferDetail>("/stock-transfers", id);

  return (
    <FormDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Detail Transfer Stok"
      description={data ? `${data.transferNumber} · ${data.status}` : undefined}
      className="max-w-2xl"
    >
      {isPending ? (
        <div className="py-10 text-center text-sm text-muted-foreground">Memuat…</div>
      ) : error || !data ? (
        <LoadError description="Gagal memuat detail." />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4 text-xs">
            <Row label="Dari Gudang" value={data.fromWarehouse?.name ?? "—"} />
            <Row label="Ke Gudang" value={data.toWarehouse?.name ?? "—"} />
            <Row label="Tanggal" value={formatDate(data.transferDate)} />
            <div className="flex flex-col gap-0.5">
              <span className="text-[11px] uppercase tracking-wide text-muted-foreground">Status</span>
              <StatusBadge status={data.status} />
            </div>
          </div>
          {data.notes ? (
            <p className="text-xs text-muted-foreground">{data.notes}</p>
          ) : null}
          <div className="overflow-hidden rounded-xl border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>Produk</TableHead>
                  <TableHead className="text-right">Kuantitas</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="py-8 text-center text-xs text-muted-foreground">
                      Belum ada item.
                    </TableCell>
                  </TableRow>
                ) : (
                  data.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-mono text-xs tabular-nums">
                        {item.variant.sku}
                      </TableCell>
                      <TableCell className="text-xs">
                        {item.variant.product?.name ?? item.variant.variantName ?? "—"}
                      </TableCell>
                      <TableCell className="text-right text-xs tabular-nums">
                        {formatQuantity(item.quantity)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </FormDialog>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
