"use client";

import { useEntityRecord } from "@/hooks/use-entity-record";
import { formatQuantity } from "@/lib/format";
import { FormDialog } from "@/components/form-dialog";
import { LoadError } from "@/components/loading-state";
import { StatusBadge } from "@/components/status-badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

type BomItem = {
  id: string;
  materialVariant: { sku: string; costPrice: string };
  quantity: string;
  scrapPercent: string | null;
};

type BomDetail = {
  id: string;
  finishedVariant: { sku: string; variantName: string | null };
  version: string;
  outputQuantity: string;
  isActive: boolean;
  items: BomItem[];
};

export default function BomDetailDialog({
  id,
  onClose,
}: {
  id: string;
  onClose: () => void;
}) {
  const { data, isPending, error } = useEntityRecord<BomDetail>(
    "/bill-of-materials",
    id,
  );

  return (
    <FormDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Detail BOM"
      description={
        data ? `${data.finishedVariant.sku} · v${data.version}` : undefined
      }
      className="max-w-2xl"
    >
      {isPending ? (
        <div className="py-10 text-center text-sm text-muted-foreground">Memuat…</div>
      ) : error || !data ? (
        <LoadError description="Gagal memuat detail BOM." />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4 text-xs sm:grid-cols-3">
            <Row label="Produk Jadi" value={`${data.finishedVariant.sku} · ${data.finishedVariant.variantName ?? ""}`} />
            <Row label="Versi" value={data.version} />
            <Row label="Output Qty" value={formatQuantity(data.outputQuantity)} />
            <div className="flex flex-col gap-1">
              <span className="text-[11px] uppercase tracking-wide text-muted-foreground">Status</span>
              <StatusBadge status={data.isActive ? "active" : "inactive"} />
            </div>
          </div>
          <div className="overflow-hidden rounded-xl border border-border dark:border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Material</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Scrap %</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="py-8 text-center text-xs text-muted-foreground">
                      Belum ada material.
                    </TableCell>
                  </TableRow>
                ) : (
                  data.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-mono text-xs tabular-nums">{item.materialVariant.sku}</TableCell>
                      <TableCell className="text-right text-xs tabular-nums">{formatQuantity(item.quantity)}</TableCell>
                      <TableCell className="text-right text-xs tabular-nums">{item.scrapPercent ? `${item.scrapPercent}%` : "—"}</TableCell>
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
