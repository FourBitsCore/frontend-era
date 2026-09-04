"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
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
import { Textarea } from "@/components/ui/textarea";
import type { PaginatedResponse } from "@/lib/erp-types";

interface DeliveryFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

type SalesOrderOption = { id: string; orderNumber: string; status: string };
type WarehouseOption = { id: string; code: string; name: string; status: string };
type VariantOption = { id: string; sku: string; variantName: string };

type LineItem = {
  variantId: string;
  quantity: string;
  batchId: string;
  serialId: string;
};

export default function DeliveryFormDialog({
  open,
  onOpenChange,
  onSaved,
}: DeliveryFormProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Buat Pengiriman"
      description="Buat pengiriman barang untuk sales order yang dikonfirmasi."
      className="max-w-2xl"
    >
      <DeliveryForm
        key="new"
        onSaved={onSaved}
        onClose={() => onOpenChange(false)}
      />
    </FormDialog>
  );
}

function useReferenceData() {
  return useQuery({
    queryKey: scopedKey(["/delivery-refs", "orders", "warehouses", "variants"]),
    queryFn: async () => {
      const [orderRes, whRes, variantRes] = await Promise.all([
        api.get<PaginatedResponse<SalesOrderOption>>(
          "/sales-orders?limit=100&status=confirmed&sort=createdAt:desc",
        ),
        api.get<PaginatedResponse<WarehouseOption>>("/warehouses?limit=100&sort=name:asc"),
        api.get<PaginatedResponse<VariantOption>>(
          "/product-variants?limit=100&sort=variantName:asc",
        ),
      ]);
      return {
        salesOrders: orderRes.data,
        warehouses: whRes.data,
        variants: variantRes.data,
      };
    },
  });
}

function DeliveryForm({
  onSaved,
  onClose,
}: {
  onSaved: () => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();

  const [salesOrderId, setSalesOrderId] = useState("");
  const [warehouseId, setWarehouseId] = useState("");
  const [deliveryDate, setDeliveryDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<LineItem[]>([
    { variantId: "", quantity: "1", batchId: "", serialId: "" },
  ]);

  const ref = useReferenceData();
  const salesOrders = ref.data?.salesOrders ?? [];
  const warehouses = ref.data?.warehouses ?? [];
  const variants = ref.data?.variants ?? [];

  const activeWarehouses = warehouses.filter((w) => w.status === "active");

  const saveHandler = useMutation({
    mutationFn: (data: Record<string, unknown>) => api.post("/deliveries", data),
    onSuccess: () => {
      toast.success("Pengiriman dibuat");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/deliveries"]) });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menyimpan pengiriman");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const validItems = items.filter((i) => i.variantId && Number(i.quantity) > 0);
    if (validItems.length === 0) {
      toast.error("Tambahkan minimal satu item");
      return;
    }
    if (!salesOrderId) {
      toast.error("Pilih sales order");
      return;
    }
    if (!warehouseId) {
      toast.error("Pilih gudang");
      return;
    }
    saveHandler.mutate({
      salesOrderId,
      warehouseId,
      deliveryDate,
      notes: notes || undefined,
      items: validItems.map((i) => ({
        variantId: i.variantId,
        quantity: i.quantity || "1",
        batchId: i.batchId || undefined,
        serialId: i.serialId || undefined,
      })),
    });
  }

  function updateItem(index: number, patch: Partial<LineItem>) {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    );
  }

  function addItem() {
    setItems((prev) => [
      ...prev,
      { variantId: "", quantity: "1", batchId: "", serialId: "" },
    ]);
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="salesOrder" className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Sales Order *
          </Label>
          <Select value={salesOrderId} onValueChange={setSalesOrderId}>
            <SelectTrigger id="salesOrder" className="h-9">
              <SelectValue placeholder="Pilih sales order" />
            </SelectTrigger>
            <SelectContent>
              {salesOrders.length === 0 ? (
                <div className="px-2 py-1.5 text-sm text-muted-foreground">
                  {ref.isLoading ? "Memuat…" : "Tidak ada sales order terkonfirmasi"}
                </div>
              ) : (
                salesOrders.map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    {o.orderNumber}
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="warehouse" className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Gudang *
          </Label>
          <Select value={warehouseId} onValueChange={setWarehouseId}>
            <SelectTrigger id="warehouse" className="h-9">
              <SelectValue placeholder="Pilih gudang" />
            </SelectTrigger>
            <SelectContent>
              {activeWarehouses.length === 0 ? (
                <div className="px-2 py-1.5 text-sm text-muted-foreground">
                  {ref.isLoading ? "Memuat…" : "Tidak ada gudang"}
                </div>
              ) : (
                activeWarehouses.map((w) => (
                  <SelectItem key={w.id} value={w.id}>
                    {w.code} — {w.name}
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="deliveryDate" className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Tanggal Pengiriman *
          </Label>
          <Input
            id="deliveryDate"
            type="date"
            value={deliveryDate}
            onChange={(e) => setDeliveryDate(e.target.value)}
            className="h-9 text-sm"
            required
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">
          Item
        </Label>
        <div className="flex flex-col gap-2">
          {items.map((item, index) => (
            <div
              key={index}
              className="flex flex-col gap-2 rounded-lg border border-black/5 p-3 dark:border-white/[0.08]"
            >
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div className="flex flex-col gap-1.5">
                  <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    Produk *
                  </Label>
                  <Select
                    value={item.variantId}
                    onValueChange={(v) => updateItem(index, { variantId: v })}
                  >
                    <SelectTrigger className="h-8">
                      <SelectValue placeholder="Pilih produk" />
                    </SelectTrigger>
                    <SelectContent>
                      {variants.length === 0 ? (
                        <div className="px-2 py-1.5 text-sm text-muted-foreground">
                          {ref.isLoading ? "Memuat…" : "Tidak ada produk"}
                        </div>
                      ) : (
                        variants.map((v) => (
                          <SelectItem key={v.id} value={v.id}>
                            {v.sku} — {v.variantName}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    Qty *
                  </Label>
                  <Input
                    type="number"
                    min="0"
                    step="any"
                    value={item.quantity}
                    onChange={(e) => updateItem(index, { quantity: e.target.value })}
                    className="h-8 text-sm"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    Batch
                  </Label>
                  <Input
                    value={item.batchId}
                    onChange={(e) => updateItem(index, { batchId: e.target.value })}
                    placeholder="ID batch (opsional)"
                    className="h-8 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    Serial
                  </Label>
                  <Input
                    value={item.serialId}
                    onChange={(e) => updateItem(index, { serialId: e.target.value })}
                    placeholder="ID serial (opsional)"
                    className="h-8 text-sm"
                  />
                </div>
              </div>
              {items.length > 1 ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="self-end gap-1 rounded-full text-xs text-destructive"
                  onClick={() => removeItem(index)}
                >
                  <Trash className="size-3" weight="light" />
                  Hapus
                </Button>
              ) : null}
            </div>
          ))}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="self-start gap-1 rounded-full"
          onClick={addItem}
        >
          <Plus className="size-3.5" weight="light" />
          Tambah item
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="notes" className="text-[11px] uppercase tracking-wide text-muted-foreground">
          Catatan
        </Label>
        <Textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder="Catatan pengiriman (opsional)"
          className="text-sm"
        />
      </div>

      <div className="mt-1 flex justify-end gap-2">
        <Button type="button" variant="outline" className="rounded-full" onClick={onClose}>
          Batal
        </Button>
        <Button
          type="submit"
          disabled={saveHandler.isPending}
          className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
        >
          {saveHandler.isPending ? "Menyimpan…" : "Buat"}
        </Button>
      </div>
    </form>
  );
}