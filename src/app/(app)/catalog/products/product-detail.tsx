"use client";

import { useEntityRecord } from "@/hooks/use-entity-record";
import { formatMoney } from "@/lib/format";
import { FormDialog } from "@/components/form-dialog";
import { LoadError } from "@/components/loading-state";
import { StatusBadge } from "@/components/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const PRODUCT_TYPES = [
  { value: "simple", label: "Simple" },
  { value: "variable", label: "Variable" },
  { value: "service", label: "Service" },
  { value: "raw_material", label: "Bahan Baku" },
  { value: "finished_good", label: "Barang Jadi" },
];

function productTypeLabel(value: string): string {
  return PRODUCT_TYPES.find((t) => t.value === value)?.label ?? value;
}

type ProductVariant = {
  id: string;
  sku: string;
  variantName: string | null;
  costPrice: string;
  sellingPrice: string;
  status: string;
};

type ProductDetail = {
  id: string;
  code: string;
  name: string;
  productType: string;
  status: string;
  baseUnitId: string | null;
  baseUnit?: { code: string; name: string } | null;
  trackBatch: boolean;
  trackSerial: boolean;
  variants: ProductVariant[];
};

export default function ProductDetailDialog({
  id,
  onClose,
}: {
  id: string;
  onClose: () => void;
}) {
  const { data, isPending, error } = useEntityRecord<ProductDetail>("/products", id);

  return (
    <FormDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Detail Produk"
      description={data ? `${data.code} · ${data.name}` : undefined}
      className="max-w-2xl"
    >
      {isPending ? (
        <div className="py-10 text-center text-sm text-muted-foreground">Memuat…</div>
      ) : error || !data ? (
        <LoadError description="Gagal memuat detail." />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4 text-xs">
            <Row label="Tipe Produk" value={productTypeLabel(data.productType)} />
            <Row label="Status" value={data.status} />
            <Row
              label="Base Unit"
              value={
                data.baseUnit
                  ? `${data.baseUnit.code} · ${data.baseUnit.name}`
                  : data.baseUnitId ?? "—"
              }
            />
            <Row
              label="Pelacakan"
              value={
                data.trackBatch && data.trackSerial
                  ? "Batch + Serial"
                  : data.trackBatch
                    ? "Batch"
                    : data.trackSerial
                      ? "Serial"
                      : "—"
              }
            />
          </div>
          <div className="overflow-hidden rounded-xl border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>Varian</TableHead>
                  <TableHead>Cost</TableHead>
                  <TableHead>Harga Jual</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.variants.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="py-8 text-center text-xs text-muted-foreground"
                    >
                      Belum ada varian.
                    </TableCell>
                  </TableRow>
                ) : (
                  data.variants.map((v) => (
                    <TableRow key={v.id}>
                      <TableCell className="font-mono text-xs tabular-nums">{v.sku}</TableCell>
                      <TableCell className="text-xs">{v.variantName ?? "—"}</TableCell>
                      <TableCell className="text-xs tabular-nums">
                        {formatMoney(v.costPrice)}
                      </TableCell>
                      <TableCell className="text-xs tabular-nums">
                        {formatMoney(v.sellingPrice)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={v.status} />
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
      <span className="font-medium capitalize">{value}</span>
    </div>
  );
}
