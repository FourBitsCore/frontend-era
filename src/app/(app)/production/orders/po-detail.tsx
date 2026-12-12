"use client";

import { useEntityRecord } from "@/hooks/use-entity-record";
import { formatDate, formatQuantity } from "@/lib/format";
import { FormDialog } from "@/components/form-dialog";
import { LoadError } from "@/components/loading-state";
import { StatusBadge } from "@/components/status-badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

type PoMaterial = {
  materialVariant: { sku: string; variantName: string | null; costPrice: string };
  plannedQuantity: string;
  usedQuantity: string;
};

type PoDetail = {
  id: string;
  orderNumber: string;
  bom: { id: string; version: string };
  warehouse: { code: string; name: string };
  quantity: string;
  plannedDate: string;
  status: string;
  materials: PoMaterial[];
};

export default function ProductionOrderDetailDialog({
  id,
  onClose,
}: {
  id: string;
  onClose: () => void;
}) {
  const { data, isPending, error } = useEntityRecord<PoDetail>(
    "/production-orders",
    id,
  );

  return (
    <FormDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Detail Production Order"
      description={data ? data.orderNumber : undefined}
      className="max-w-2xl"
    >
      {isPending ? (
        <div className="py-10 text-center text-sm text-muted-foreground">Memuat…</div>
      ) : error || !data ? (
        <LoadError description="Gagal memuat detail production order." />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4 text-xs sm:grid-cols-3">
            <Row label="BOM" value={`v${data.bom.version}`} />
            <Row label="Gudang" value={`${data.warehouse.code} · ${data.warehouse.name}`} />
            <Row label="Quantity" value={formatQuantity(data.quantity)} />
            <Row label="Tanggal Rencana" value={formatDate(data.plannedDate)} />
            <div className="flex flex-col gap-1">
              <span className="text-[11px] uppercase tracking-wide text-muted-foreground">Status</span>
              <StatusBadge status={data.status} />
            </div>
          </div>
          <div className="overflow-hidden rounded-xl border border-border dark:border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Material</TableHead>
                  <TableHead className="text-right">Rencana</TableHead>
                  <TableHead className="text-right">Terpakai</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.materials.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="py-8 text-center text-xs text-muted-foreground">
                      Belum ada material.
                    </TableCell>
                  </TableRow>
                ) : (
                  data.materials.map((m, i) => (
                    <TableRow key={`${m.materialVariant.sku}-${i}`}>
                      <TableCell className="text-xs">
                        <span className="font-mono font-medium">{m.materialVariant.sku}</span>
                        {m.materialVariant.variantName ? (
                          <span className="ml-2 text-muted-foreground">{m.materialVariant.variantName}</span>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-right text-xs tabular-nums">{formatQuantity(m.plannedQuantity)}</TableCell>
                      <TableCell className="text-right text-xs tabular-nums">{formatQuantity(m.usedQuantity)}</TableCell>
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
