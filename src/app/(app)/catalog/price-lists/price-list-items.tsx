"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, TrashSimple } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { formatMoney } from "@/lib/format";
import { FormDialog } from "@/components/form-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface PriceListRow {
  id: string;
  code: string;
  name: string;
  currencyCode: string;
  status: string;
}

interface PriceListItem {
  variantId: string;
  variant?: {
    sku: string;
    variantName: string | null;
  };
  price: string;
  minQuantity: string;
}

interface PriceListDetail extends PriceListRow {
  items: PriceListItem[];
}

interface RowInput {
  variantId: string;
  price: string;
  minQuantity: string;
}

interface PriceListItemsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: PriceListRow | null;
  detail?: PriceListDetail;
  isPending: boolean;
  error: boolean;
  onSaved: () => void;
}

export default function PriceListItemsDialog({
  open,
  onOpenChange,
  target,
  detail,
  isPending,
  error,
  onSaved,
}: PriceListItemsProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Kelola Item Daftar Harga"
      description={target ? `${target.code} · ${target.name}` : undefined}
      className="max-w-2xl"
    >
      {isPending ? (
        <div className="py-10 text-center text-sm text-muted-foreground">Memuat item…</div>
      ) : error || !detail ? (
        <div className="py-10 text-center text-sm text-muted-foreground">
          Gagal memuat item daftar harga.
        </div>
      ) : (
        <ItemsEditor
          key={detail.id}
          target={detail}
          detail={detail}
          onSaved={onSaved}
          onClose={() => onOpenChange(false)}
        />
      )}
    </FormDialog>
  );
}

function ItemsEditor({
  target,
  detail,
  onSaved,
  onClose,
}: {
  target: PriceListRow;
  detail: PriceListDetail;
  onSaved: () => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [rows, setRows] = useState<RowInput[]>(
    detail.items?.map((i) => ({
      variantId: i.variantId,
      price: i.price,
      minQuantity: i.minQuantity || "1",
    })) ?? [],
  );

  const saveHandler = useMutation({
    mutationFn: (items: RowInput[]) => api.put(`/price-lists/${target.id}/items`, { items }),
    onSuccess: () => {
      toast.success("Item daftar harga diperbarui");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/price-lists"]) });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menyimpan item");
    },
  });

  function updateRow(index: number, field: keyof RowInput, value: string) {
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, [field]: value } : r)));
  }

  function addRow() {
    setRows((prev) => [...prev, { variantId: "", price: "0", minQuantity: "1" }]);
  }

  function removeRow(index: number) {
    setRows((prev) => prev.filter((_, i) => i !== index));
  }

  const cleanItems = rows
    .filter((r) => r.variantId.trim())
    .map((r) => ({
      variantId: r.variantId.trim(),
      price: r.price || "0",
      minQuantity: r.minQuantity || "1",
    }));

  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-hidden rounded-xl border border-black/5 dark:border-white/[0.08]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-[11px] uppercase tracking-wide">Varian ID</TableHead>
              <TableHead className="text-[11px] uppercase tracking-wide">Harga</TableHead>
              <TableHead className="text-[11px] uppercase tracking-wide">Min. Qty</TableHead>
              <TableHead className="w-9 text-right" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="py-8 text-center text-xs text-muted-foreground">
                  Belum ada item.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((r, index) => (
                <TableRow key={index}>
                  <TableCell>
                    <Input
                      value={r.variantId}
                      onChange={(e) => updateRow(index, "variantId", e.target.value)}
                      placeholder="uuid varian"
                      className="h-9 w-56 text-xs"
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      value={r.price}
                      onChange={(e) => updateRow(index, "price", e.target.value)}
                      className="h-9 w-32 text-xs"
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      value={r.minQuantity}
                      onChange={(e) => updateRow(index, "minQuantity", e.target.value)}
                      className="h-9 w-24 text-xs"
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8 text-destructive hover:text-destructive"
                      onClick={() => removeRow(index)}
                    >
                      <TrashSimple className="size-4" weight="light" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {detail.items.length > 0 ? (
        <div className="flex flex-col gap-3">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Item saat ini
          </span>
          <div className="rounded-xl border border-black/5 dark:border-white/[0.08]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-[11px] uppercase tracking-wide">SKU</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide">Varian</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide">Harga</TableHead>
                  <TableHead className="text-[11px] uppercase tracking-wide">Min. Qty</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {detail.items.map((i, idx) => (
                  <TableRow key={idx}>
                    <TableCell className="font-mono text-xs tabular-nums">
                      {i.variant?.sku ?? "—"}
                    </TableCell>
                    <TableCell className="text-xs">{i.variant?.variantName ?? "—"}</TableCell>
                    <TableCell className="text-xs tabular-nums">{formatMoney(i.price)}</TableCell>
                    <TableCell className="text-xs tabular-nums">{i.minQuantity}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      ) : null}

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-fit rounded-full"
        onClick={addRow}
      >
        <Plus className="size-3.5" weight="light" />
        Tambah item
      </Button>

      <div className="mt-1 flex justify-end gap-2">
        <Button type="button" variant="outline" className="rounded-full" onClick={onClose}>
          Batal
        </Button>
        <Button
          type="button"
          disabled={saveHandler.isPending}
          onClick={() => saveHandler.mutate(cleanItems)}
          className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
        >
          {saveHandler.isPending ? "Menyimpan…" : "Simpan item"}
        </Button>
      </div>
    </div>
  );
}
