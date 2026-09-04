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

interface SupplierOption {
  id: string;
  name: string;
  code: string;
  status: string;
}

interface PurchaseOrderOption {
  id: string;
  orderNumber: string;
  supplierId?: string;
  status: string;
}

interface VariantOption {
  id: string;
  sku: string;
  variantName: string;
  status: string;
}

interface TaxOption {
  id: string;
  code: string;
  status: string;
}

interface ItemDraft {
  key: number;
  variantId: string;
  quantity: string;
  unitPrice: string;
  discountAmount: string;
  taxId: string;
}

interface InvoiceFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export default function InvoiceFormDialog({
  open,
  onOpenChange,
  onSaved,
}: InvoiceFormProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Buat Purchase Invoice"
      description="Tagihan dari pemasok. Total dihitung otomatis oleh server."
      className="max-w-3xl"
    >
      <InvoiceForm key="new" onSaved={onSaved} onClose={() => onOpenChange(false)} />
    </FormDialog>
  );
}

function InvoiceForm({
  onSaved,
  onClose,
}: {
  onSaved: () => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [nextKey, setNextKey] = useState(1);

  const [supplierId, setSupplierId] = useState("");
  const [purchaseOrderId, setPurchaseOrderId] = useState("");
  const [supplierInvoiceNumber, setSupplierInvoiceNumber] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState("");
  const [items, setItems] = useState<ItemDraft[]>([
    { key: 0, variantId: "", quantity: "1", unitPrice: "", discountAmount: "0", taxId: "" },
  ]);

  const suppliersQuery = useQuery({
    queryKey: [...scopedKey(["/suppliers"]), { status: "active", limit: 200 }],
    queryFn: () =>
      api.get<PaginatedResponse<SupplierOption>>(
        `/suppliers${toQueryString({ status: "active", limit: 200 })}`,
      ),
  });
  const poQuery = useQuery({
    queryKey: [...scopedKey(["/purchase-orders"]), { limit: 200 }],
    queryFn: () =>
      api.get<PaginatedResponse<PurchaseOrderOption>>(
        `/purchase-orders${toQueryString({ limit: 200 })}`,
      ),
  });
  const variantsQuery = useQuery({
    queryKey: [...scopedKey(["/product-variants"]), { status: "active", limit: 200 }],
    queryFn: () =>
      api.get<PaginatedResponse<VariantOption>>(
        `/product-variants${toQueryString({ status: "active", limit: 200 })}`,
      ),
  });
  const taxesQuery = useQuery({
    queryKey: [...scopedKey(["/taxes"]), { status: "active", limit: 200 }],
    queryFn: () =>
      api.get<PaginatedResponse<TaxOption>>(
        `/taxes${toQueryString({ status: "active", limit: 200 })}`,
      ),
  });

  const suppliers = suppliersQuery.data?.data ?? [];
  const purchaseOrders = poQuery.data?.data ?? [];
  const variants = variantsQuery.data?.data ?? [];
  const taxes = taxesQuery.data?.data ?? [];

  const billablePo = purchaseOrders.filter(
    (po) =>
      po.status === "approved" ||
      po.status === "partially_received" ||
      po.status === "received",
  );
  const filteredPo = supplierId
    ? billablePo.filter((po) => po.supplierId === supplierId)
    : billablePo;

  const saveHandler = useMutation({
    mutationFn: (data: Record<string, unknown>) => api.post("/purchase-invoices", data),
    onSuccess: () => {
      toast.success("Purchase Invoice dibuat");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/purchase-invoices"]) });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menyimpan invoice");
    },
  });

  function addItem() {
    setItems((prev) => [
      ...prev,
      { key: nextKey, variantId: "", quantity: "1", unitPrice: "", discountAmount: "0", taxId: "" },
    ]);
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
    if (!supplierId) {
      toast.error("Pilih pemasok");
      return;
    }
    const validItems = items.filter((i) => i.variantId && i.quantity);
    if (validItems.length === 0) {
      toast.error("Minimal satu item dengan varian dan qty");
      return;
    }
    saveHandler.mutate({
      supplierId,
      purchaseOrderId: purchaseOrderId || undefined,
      supplierInvoiceNumber: supplierInvoiceNumber || undefined,
      invoiceDate,
      dueDate: dueDate || undefined,
      items: validItems.map((i) => ({
        variantId: i.variantId,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        discountAmount: i.discountAmount || "0",
        taxId: i.taxId || undefined,
      })),
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Pemasok *">
          <Select value={supplierId} onValueChange={setSupplierId} required>
            <SelectTrigger className="h-9 w-full">
              <SelectValue placeholder="Pilih pemasok" />
            </SelectTrigger>
            <SelectContent>
              {suppliers.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.code} — {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Purchase Order (opsional)">
          <Select
            value={purchaseOrderId || "__none"}
            onValueChange={(v) => setPurchaseOrderId(v === "__none" ? "" : v)}
          >
            <SelectTrigger className="h-9 w-full">
              <SelectValue placeholder="Dari PO" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none">Tanpa PO</SelectItem>
              {filteredPo.map((po) => (
                <SelectItem key={po.id} value={po.id}>
                  {po.orderNumber}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="No. Invoice Pemasok">
          <Input
            value={supplierInvoiceNumber}
            onChange={(e) => setSupplierInvoiceNumber(e.target.value)}
            placeholder="INV-SUP-001"
            className="h-9 text-sm"
          />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Tanggal *">
            <Input
              type="date"
              value={invoiceDate}
              onChange={(e) => setInvoiceDate(e.target.value)}
              className="h-9 text-sm"
              required
            />
          </Field>
          <Field label="Jatuh Tempo">
            <Input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="h-9 text-sm"
            />
          </Field>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">Item</Label>
        <div className="overflow-hidden rounded-xl border border-black/5 dark:border-white/[0.08]">
          {items.map((item) => (
            <div
              key={item.key}
              className="grid grid-cols-12 gap-2 border-b border-black/5 p-3 last:border-b-0 dark:border-white/[0.08]"
            >
              <div className="col-span-12 sm:col-span-4">
                <Select value={item.variantId} onValueChange={(v) => updateItem(item.key, "variantId", v)}>
                  <SelectTrigger className="h-9 w-full">
                    <SelectValue placeholder="Varian" />
                  </SelectTrigger>
                  <SelectContent>
                    {variants.map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        {v.sku} — {v.variantName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-3 sm:col-span-2">
                <Input
                  type="number"
                  min="1"
                  value={item.quantity}
                  onChange={(e) => updateItem(item.key, "quantity", e.target.value)}
                  placeholder="Qty"
                  className="h-9 text-sm"
                />
              </div>
              <div className="col-span-4 sm:col-span-2">
                <Input
                  type="number"
                  min="0"
                  value={item.unitPrice}
                  onChange={(e) => updateItem(item.key, "unitPrice", e.target.value)}
                  placeholder="Harga"
                  className="h-9 text-sm"
                />
              </div>
              <div className="col-span-3 sm:col-span-1">
                <Input
                  type="number"
                  min="0"
                  value={item.discountAmount}
                  onChange={(e) => updateItem(item.key, "discountAmount", e.target.value)}
                  placeholder="Diskon"
                  className="h-9 text-sm"
                />
              </div>
              <div className="col-span-9 sm:col-span-2">
                <Select
                  value={item.taxId || "__none"}
                  onValueChange={(v) => updateItem(item.key, "taxId", v === "__none" ? "" : v)}
                >
                  <SelectTrigger className="h-9 w-full">
                    <SelectValue placeholder="Pajak" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none">Tanpa pajak</SelectItem>
                    {taxes.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.code}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-12 sm:col-span-1 flex items-center justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8 text-muted-foreground hover:text-destructive"
                  onClick={() => removeItem(item.key)}
                  disabled={items.length === 1}
                  aria-label="Hapus item"
                >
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
        <Button type="button" variant="outline" className="rounded-full" onClick={onClose}>
          Batal
        </Button>
        <Button
          type="submit"
          disabled={!supplierId || saveHandler.isPending}
          className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
        >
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
