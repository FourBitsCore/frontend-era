"use client";

import { useState } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { Plus, TrashSimple } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { toQueryString } from "@/lib/api";
import type { PaginatedResponse } from "@/lib/erp-types";
import { FormDialog } from "@/components/form-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";

interface VariantOption {
  id: string;
  sku: string;
  variantName: string | null;
  product: { code: string; name: string } | null;
}

interface BomItemDraft {
  key: number;
  materialVariantId: string;
  quantity: string;
  scrapPercent: string;
}

interface BomFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export default function BomFormDialog({
  open,
  onOpenChange,
  onSaved,
}: BomFormProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Tambah BOM"
      description="Buat resep produksi baru. Pilih produk jadi dan daftar material."
      className="max-w-2xl"
    >
      <BomForm
        onSaved={onSaved}
        onClose={() => onOpenChange(false)}
      />
    </FormDialog>
  );
}

function BomForm({
  onSaved,
  onClose,
}: {
  onSaved: () => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [nextKey, setNextKey] = useState(1);

  const [finishedVariantId, setFinishedVariantId] = useState("");
  const [version, setVersion] = useState("1");
  const [outputQuantity, setOutputQuantity] = useState("1");
  const [items, setItems] = useState<BomItemDraft[]>([
    { key: 0, materialVariantId: "", quantity: "1", scrapPercent: "" },
  ]);

  const variantsQuery = useQuery({
    queryKey: scopedKey(["/product-variants", "bom-ref"]),
    queryFn: () =>
      api.get<PaginatedResponse<VariantOption>>(
        `/product-variants${toQueryString({ status: "active", limit: 200 })}`,
      ),
  });

  const variants = variantsQuery.data?.data ?? [];

  const saveHandler = useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      api.post("/bill-of-materials", data),
    onSuccess: () => {
      toast.success("BOM ditambahkan");
      queryClient.invalidateQueries({
        queryKey: scopedKey(["/bill-of-materials"]),
      });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menyimpan BOM");
    },
  });

  function addItem() {
    setItems((prev) => [
      ...prev,
      { key: nextKey, materialVariantId: "", quantity: "1", scrapPercent: "" },
    ]);
    setNextKey((k) => k + 1);
  }

  function removeItem(key: number) {
    setItems((prev) => prev.filter((i) => i.key !== key));
  }

  function updateItem(key: number, field: keyof BomItemDraft, value: string) {
    setItems((prev) =>
      prev.map((i) => (i.key === key ? { ...i, [field]: value } : i)),
    );
  }

  function variantLabel(v: VariantOption) {
    const productName = v.product?.name ?? v.product?.code ?? "";
    return productName
      ? `${v.sku} · ${v.variantName ?? v.sku} (${productName})`
      : `${v.sku}${v.variantName ? ` · ${v.variantName}` : ""}`;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const validItems = items.filter((i) => i.materialVariantId && i.quantity);
    if (validItems.length === 0) {
      toast.error("Minimal satu material dengan varian dan qty");
      return;
    }
    saveHandler.mutate({
      finishedVariantId,
      version: version || undefined,
      outputQuantity,
      items: validItems.map((i) => ({
        materialVariantId: i.materialVariantId,
        quantity: i.quantity,
        scrapPercent: i.scrapPercent || undefined,
      })),
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label
            htmlFor="finishedVariantId"
            className="text-[11px] uppercase tracking-wide text-muted-foreground"
          >
            Produk Jadi *
          </Label>
          <Select
            value={finishedVariantId}
            onValueChange={setFinishedVariantId}
          >
            <SelectTrigger id="finishedVariantId" className="h-9 w-full">
              <SelectValue placeholder="Pilih varian produk jadi" />
            </SelectTrigger>
            <SelectContent>
              {variants.map((v) => (
                <SelectItem key={v.id} value={v.id}>
                  {variantLabel(v)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-2">
            <Label
              htmlFor="version"
              className="text-[11px] uppercase tracking-wide text-muted-foreground"
            >
              Versi
            </Label>
            <Input
              id="version"
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              placeholder="1"
              className="h-9 text-sm"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label
              htmlFor="outputQuantity"
              className="text-[11px] uppercase tracking-wide text-muted-foreground"
            >
              Output Qty *
            </Label>
            <Input
              id="outputQuantity"
              type="number"
              min="0.001"
              step="any"
              value={outputQuantity}
              onChange={(e) => setOutputQuantity(e.target.value)}
              required
              placeholder="1"
              className="h-9 text-sm"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Material
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-full"
            onClick={addItem}
          >
            <Plus className="size-3.5" weight="light" />
            Tambah material
          </Button>
        </div>
        {items.map((item) => (
          <div
            key={item.key}
            className="flex flex-col gap-3 rounded-xl border border-black/5 p-3 dark:border-white/[0.08]"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
              <div className="flex-1 flex flex-col gap-2">
                <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">
                  Material *
                </Label>
                <Select
                  value={item.materialVariantId}
                  onValueChange={(v) =>
                    updateItem(item.key, "materialVariantId", v)
                  }
                >
                  <SelectTrigger className="h-9 w-full">
                    <SelectValue placeholder="Pilih varian material" />
                  </SelectTrigger>
                  <SelectContent>
                    {variants
                      .filter((v) => v.id !== finishedVariantId)
                      .map((v) => (
                        <SelectItem key={v.id} value={v.id}>
                          {variantLabel(v)}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-3 sm:w-56">
                <div className="flex-1 flex flex-col gap-2">
                  <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">
                    Qty *
                  </Label>
                  <Input
                    type="number"
                    min="0.001"
                    step="any"
                    value={item.quantity}
                    onChange={(e) =>
                      updateItem(item.key, "quantity", e.target.value)
                    }
                    required
                    placeholder="1"
                    className="h-9 text-sm"
                  />
                </div>
                <div className="flex-1 flex flex-col gap-2">
                  <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">
                    Scrap %
                  </Label>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    step="any"
                    value={item.scrapPercent}
                    onChange={(e) =>
                      updateItem(item.key, "scrapPercent", e.target.value)
                    }
                    placeholder="0"
                    className="h-9 text-sm"
                  />
                </div>
              </div>
            </div>
            {item.key > 0 ? (
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="rounded-full text-destructive hover:text-destructive"
                  onClick={() => removeItem(item.key)}
                >
                  <TrashSimple className="size-3.5" weight="light" />
                  Hapus
                </Button>
              </div>
            ) : null}
          </div>
        ))}
      </div>

      <div className="mt-1 flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          className="rounded-full"
          onClick={onClose}
        >
          Batal
        </Button>
        <Button
          type="submit"
          disabled={
            !finishedVariantId.trim() ||
            !outputQuantity.trim() ||
            saveHandler.isPending
          }
          className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
        >
          {saveHandler.isPending ? "Menyimpan…" : "Tambah"}
        </Button>
      </div>
    </form>
  );
}