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

type OpnameItem = {
  id: string;
  variant: {
    sku: string;
    variantName: string | null;
    product: { code: string; name: string } | null;
  };
  systemQuantity: string;
  countedQuantity: string;
};

type OpnameDetail = {
  id: string;
  opnameNumber: string;
  warehouse: { code: string; name: string } | null;
  opnameDate: string;
  status: string;
  items: OpnameItem[];
};

export default function OpnameDetailDialog({
  id,
  onClose,
}: {
  id: string;
  onClose: () => void;
}) {
  const { data, isPending, error } = useEntityRecord<OpnameDetail>("/stock-opnames", id);

  return (
    <FormDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Detail Opname Stok"
      description={data ? `${data.opnameNumber} · ${data.status}` : undefined}
      className="max-w-2xl"
    >
      {isPending ? (
        <div className="py-10 text-center text-sm text-muted-foreground">Memuat…</div>
      ) : error || !data ? (
        <LoadError description="Gagal memuat detail." />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4 text-xs">
            <Row label="Gudang" value={data.warehouse?.name ?? "—"} />
            <Row label="Tanggal" value={formatDate(data.opnameDate)} />
            <div className="flex flex-col gap-0.5">
              <span className="text-[11px] uppercase tracking-wide text-muted-foreground">Status</span>
              <StatusBadge status={data.status} />
            </div>
          </div>
          <div className="overflow-hidden rounded-xl border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>Produk</TableHead>
                  <TableHead className="text-right">Sistem</TableHead>
                  <TableHead className="text-right">Aktual</TableHead>
                  <TableHead className="text-right">Selisih</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-8 text-center text-xs text-muted-foreground">
                      Belum ada item.
                    </TableCell>
                  </TableRow>
                ) : (
                  data.items.map((item) => {
                    const diff =
                      Number(item.countedQuantity) - Number(item.systemQuantity);
                    return (
                      <TableRow key={item.id}>
                        <TableCell className="font-mono text-xs tabular-nums">
                          {item.variant.sku}
                        </TableCell>
                        <TableCell className="text-xs">
                          {item.variant.product?.name ?? item.variant.variantName ?? "—"}
                        </TableCell>
                        <TableCell className="text-right text-xs tabular-nums">
                          {formatQuantity(item.systemQuantity)}
                        </TableCell>
                        <TableCell className="text-right text-xs tabular-nums">
                          {formatQuantity(item.countedQuantity)}
                        </TableCell>
                        <TableCell
                          className={`text-right text-xs tabular-nums font-medium ${
                            diff > 0
                              ? "text-green-600"
                              : diff < 0
                                ? "text-red-600"
                                : "text-muted-foreground"
                          }`}
                        >
                          {diff > 0 ? "+" : ""}
                          {formatQuantity(diff)}
                        </TableCell>
                      </TableRow>
                    );
                  })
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
