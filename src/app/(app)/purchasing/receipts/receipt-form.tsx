"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, TrashSimple } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api, ApiError, toQueryString } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { FormDialog } from "@/components/form-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PaginatedResponse } from "@/lib/erp-types";

interface PurchaseOrderOption {
  id: string;
  orderNumber: string;
  status: string;
}

interface WarehouseOption {
  id: string;
  name: string;
  code: string;
  status: string;
}

interface VariantOption {
  id: string;
  sku: string;
  variantName: string;
  status: string;
}

interface ItemDraft {
  key: number;
  variantId: string;
  quantity: string;
  unitCost: string;
}

interface ReceiptFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export default function ReceiptFormDialog({ open, onOpenChange, onSaved }: ReceiptFormProps) {
  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title="Tambah Goods Receipt" description="Catat penerimaan barang dari pemasok." className="max-w-3xl">
      <ReceiptForm key="new" onSaved={onSaved} onClose={() => onOpenChange(false)} />
    </FormDialog>
  );
}

function ReceiptForm({ onSaved, onClose }: { onSaved: () => void; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [nextKey, setNextKey] = useState(1);

  const [purchaseOrderId, setPurchaseOrderId] = useState("");
  const [warehouseId, setWarehouseId] = useState("");
  const [receiptDate, setReceiptDate] = useState(new Date().toISOString().slice(0, 10));
  const [items, setItems] = useState<ItemDraft[]>([
    { key: 0, variantId: "", quantity: "1", unitCost: "" },
  ]);

  const poQuery = useQuery({
    queryKey: [...scopedKey(["/purchase-orders"]), { status: "approved", limit: 200 }],
    queryFn: () => api.get<PaginatedResponse<PurchaseOrderOption>>(`/purchase-orders${toQueryString({ status: "approved", limit: 200 })}`),
  });
  const warehousesQuery = useQuery({
    queryKey: [...scopedKey(["/warehouses"]), {}],
    queryFn: () => api.get<WarehouseOption[]>("/warehouses"),
  });
  const variantsQuery = useQuery({
    queryKey: [...scopedKey(["/product-variants"]), { status: "active", limit: 200 }],
    queryFn: () => api.get<PaginatedResponse<VariantOption>>(`/product-variants${toQueryString({ status: "active", limit: 200 })}`),
  });

  const purchaseOrders = poQuery.data?.data ?? [];
  const warehouses = warehousesQuery.data ?? [];
  const variants = variantsQuery.data?.data ?? [];

  const saveHandler = useMutation({
    mutationFn: (data: Record<string, unknown>) => api.post("/goods-receipts", data),
    onSuccess: () => {
      toast.success("Goods Receipt dibuat");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/goods-receipts"]) });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal membuat receipt");
    },
  });

  function addItem() {
    setItems((prev) => [...prev, { key: nextKey, variantId: "", quantity: "1", unitCost: "" }]);
    setNextKey((k) => k + 1);
  }

  function removeItem(key: number) {
    setItems((prev) => prev.filter((i) => i.key !== key));
  }

  function updateItem(key: number, field: keyof ItemDraft, value: string) {
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, [field]: value } : i)));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const validItems = items.filter((i) => i.variantId && i.quantity);
    if (validItems.length === 0) {
      toast.error("Minimal satu item dengan varian dan qty");
      return;
    }
    saveHandler.mutate({
      purchaseOrderId,
      warehouseId,
      receiptDate,
      items: validItems.map((i) => ({
        variantId: i.variantId,
        quantity: i.quantity,
        unitCost: i.unitCost,
      })),
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Purchase Order *">
          <Select value={purchaseOrderId} onValueChange={setPurchaseOrderId} required>
            <SelectTrigger className="h-9 w-full">
              <SelectValue placeholder="Pilih PO" />
            </SelectTrigger>
            <SelectContent>
              {purchaseOrders.map((po) => (
                <SelectItem key={po.id} value={po.id}>{po.orderNumber}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Gudang *">
          <Select value={warehouseId} onValueChange={setWarehouseId} required>
            <SelectTrigger className="h-9 w-full">
              <SelectValue placeholder="Pilih gudang" />
            </SelectTrigger>
            <SelectContent>
              {warehouses.map((w) => (
                <SelectItem key={w.id} value={w.id}>{w.code} — {w.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>
      <Field label="Tanggal *">
        <Input type="date" value={receiptDate} onChange={(e) => setReceiptDate(e.target.value)} className="h-9 text-sm" required />
      </Field>

      <div className="flex flex-col gap-2">
        <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">Item</Label>
        <div className="overflow-hidden rounded-xl border border-black/5 dark:border-white/[0.08]">
          {items.map((item) => (
            <div key={item.key} className="grid grid-cols-12 gap-2 border-b border-black/5 p-3 last:border-b-0 dark:border-white/[0.08]">
              <div className="col-span-12 sm:col-span-5">
                <Select value={item.variantId} onValueChange={(v) => updateItem(item.key, "variantId", v)}>
                  <SelectTrigger className="h-9 w-full">
                    <SelectValue placeholder="Varian" />
                  </SelectTrigger>
                  <SelectContent>
                    {variants.map((v) => (
                      <SelectItem key={v.id} value={v.id}>{v.sku} — {v.variantName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-4 sm:col-span-3">
                <Input type="number" min="1" value={item.quantity} onChange={(e) => updateItem(item.key, "quantity", e.target.value)} placeholder="Qty" className="h-9 text-sm" />
              </div>
              <div className="col-span-7 sm:col-span-3">
                <Input type="number" min="0" value={item.unitCost} onChange={(e) => updateItem(item.key, "unitCost", e.target.value)} placeholder="Unit Cost" className="h-9 text-sm" />
              </div>
              <div className="col-span-1 sm:col-span-1 flex items-center justify-end">
                <Button type="button" variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-destructive" onClick={() => removeItem(item.key)} disabled={items.length === 1} aria-label="Hapus item">
                  <TrashSimple className="size-3.5" weight="light" />
                </Button>
              </div>
            </div>
          ))}
        </div>
        <div>
          <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={addItem}>
            <Plus className="size-3.5" weight="light" /> Tambah item
          </Button>
        </div>
      </div>

      <div className="mt-1 flex justify-end gap-2">
        <Button type="button" variant="outline" className="rounded-full" onClick={onClose}>Batal</Button>
        <Button type="submit" disabled={!purchaseOrderId || !warehouseId || saveHandler.isPending} className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]">
          {saveHandler.isPending ? "Menyimpan…" : "Buat"}
        </Button>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}
