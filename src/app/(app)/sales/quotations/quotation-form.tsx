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

export interface QuotationValues {
  id: string;
  customerId: string;
  branchId: string;
  quotationDate: string;
  validUntil: string | null;
  notes: string | null;
}

interface QuotationFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: QuotationValues | null;
  onSaved: () => void;
}

type CustomerOption = { id: string; code: string; name: string; status: string };
type BranchOption = { id: string; code: string; name: string; status: string };
type VariantOption = { id: string; sku: string; variantName: string };
type TaxOption = { id: string; name: string; rate: string };

type LineItem = {
  variantId: string;
  quantity: string;
  unitPrice: string;
  discountAmount: string;
  taxId: string;
  description: string;
};

export default function QuotationFormDialog({
  open,
  onOpenChange,
  target,
  onSaved,
}: QuotationFormProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={target ? "Edit Quotation" : "Buat Quotation"}
      description={
        target
          ? "Perbarui detail quotation draft."
          : "Buat penawaran harga baru. Total dihitung otomatis oleh server."
      }
      className="max-w-2xl"
    >
      <QuotationForm
        key={target?.id ?? "new"}
        target={target}
        onSaved={onSaved}
        onClose={() => onOpenChange(false)}
      />
    </FormDialog>
  );
}

function useReferenceData() {
  return useQuery({
    queryKey: scopedKey(["/sales-refs", "customers", "branches", "variants", "taxes"]),
    queryFn: async () => {
      const [custRes, branchRes, variantRes, taxRes] = await Promise.all([
        api.get<PaginatedResponse<CustomerOption>>("/customers?limit=100&sort=name:asc"),
        api.get<PaginatedResponse<BranchOption>>("/branches?limit=100&sort=name:asc"),
        api.get<PaginatedResponse<VariantOption>>(
          "/product-variants?limit=100&sort=variantName:asc",
        ),
        api.get<PaginatedResponse<TaxOption>>("/taxes?limit=100&sort=name:asc"),
      ]);
      return {
        customers: custRes.data,
        branches: branchRes.data,
        variants: variantRes.data,
        taxes: taxRes.data,
      };
    },
  });
}

function QuotationForm({
  target,
  onSaved,
  onClose,
}: {
  target: QuotationValues | null;
  onSaved: () => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(target);

  const [customerId, setCustomerId] = useState(target?.customerId ?? "");
  const [branchId, setBranchId] = useState(target?.branchId ?? "");
  const [quotationDate, setQuotationDate] = useState(
    target?.quotationDate?.slice(0, 10) ?? new Date().toISOString().slice(0, 10),
  );
  const [validUntil, setValidUntil] = useState(target?.validUntil?.slice(0, 10) ?? "");
  const [notes, setNotes] = useState(target?.notes ?? "");
  const [items, setItems] = useState<LineItem[]>([
    { variantId: "", quantity: "1", unitPrice: "", discountAmount: "0", taxId: "", description: "" },
  ]);

  const ref = useReferenceData();
  const customerOptions = ref.data?.customers ?? [];
  const branchOptions = ref.data?.branches ?? [];
  const variantOptions = ref.data?.variants ?? [];
  const taxOptions = ref.data?.taxes ?? [];

  const activeCustomers = customerOptions.filter((c) => c.status === "active");
  const activeBranches = branchOptions.filter((b) => b.status === "active");

  const saveHandler = useMutation({
    mutationFn: (data: Record<string, unknown>) => {
      if (isEdit && target) {
        return api.patch(`/quotations/${target.id}`, data);
      }
      return api.post("/quotations", data);
    },
    onSuccess: () => {
      toast.success(isEdit ? "Quotation diperbarui" : "Quotation dibuat");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/quotations"]) });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menyimpan quotation");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const validItems = items.filter((i) => i.variantId && Number(i.quantity) > 0);
    if (validItems.length === 0) {
      toast.error("Tambahkan minimal satu item");
      return;
    }
    if (!customerId) {
      toast.error("Pilih pelanggan");
      return;
    }
    saveHandler.mutate({
      customerId,
      branchId: branchId || undefined,
      quotationDate,
      validUntil: validUntil || undefined,
      notes: notes || undefined,
      items: validItems.map((i) => ({
        variantId: i.variantId,
        quantity: i.quantity || "1",
        unitPrice: i.unitPrice || "0",
        discountAmount: i.discountAmount || "0",
        taxId: i.taxId || undefined,
        description: i.description || undefined,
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
      { variantId: "", quantity: "1", unitPrice: "", discountAmount: "0", taxId: "", description: "" },
    ]);
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="customer" className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Pelanggan *
          </Label>
          <Select value={customerId} onValueChange={setCustomerId}>
            <SelectTrigger id="customer" className="h-9">
              <SelectValue placeholder="Pilih pelanggan" />
            </SelectTrigger>
            <SelectContent>
              {activeCustomers.length === 0 ? (
                <div className="px-2 py-1.5 text-sm text-muted-foreground">
                  {ref.isLoading ? "Memuat…" : "Tidak ada pelanggan"}
                </div>
              ) : (
                activeCustomers.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.code} — {c.name}
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="branch" className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Cabang
          </Label>
          <Select value={branchId} onValueChange={setBranchId}>
            <SelectTrigger id="branch" className="h-9">
              <SelectValue placeholder="Pilih cabang" />
            </SelectTrigger>
            <SelectContent>
              {activeBranches.length === 0 ? (
                <div className="px-2 py-1.5 text-sm text-muted-foreground">
                  {ref.isLoading ? "Memuat…" : "Tidak ada cabang"}
                </div>
              ) : (
                activeBranches.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.code} — {b.name}
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="quotationDate" className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Tanggal *
          </Label>
          <Input
            id="quotationDate"
            type="date"
            value={quotationDate}
            onChange={(e) => setQuotationDate(e.target.value)}
            className="h-9 text-sm"
            required
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="validUntil" className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Berlaku Sampai
          </Label>
          <Input
            id="validUntil"
            type="date"
            value={validUntil}
            onChange={(e) => setValidUntil(e.target.value)}
            className="h-9 text-sm"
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
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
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
                      {variantOptions.length === 0 ? (
                        <div className="px-2 py-1.5 text-sm text-muted-foreground">
                          {ref.isLoading ? "Memuat…" : "Tidak ada produk"}
                        </div>
                      ) : (
                        variantOptions.map((v) => (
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
                    Pajak
                  </Label>
                  <Select
                    value={item.taxId || "__none"}
                    onValueChange={(v) =>
                      updateItem(index, { taxId: v === "__none" ? "" : v })
                    }
                  >
                    <SelectTrigger className="h-8">
                      <SelectValue placeholder="Tanpa pajak" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none">Tanpa pajak</SelectItem>
                      {taxOptions.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.name} ({t.rate}%)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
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
                    Harga
                  </Label>
                  <Input
                    type="number"
                    min="0"
                    step="any"
                    value={item.unitPrice}
                    onChange={(e) => updateItem(index, { unitPrice: e.target.value })}
                    className="h-8 text-sm"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    Diskon
                  </Label>
                  <Input
                    type="number"
                    min="0"
                    step="any"
                    value={item.discountAmount}
                    onChange={(e) => updateItem(index, { discountAmount: e.target.value })}
                    className="h-8 text-sm"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  Deskripsi
                </Label>
                <Input
                  value={item.description}
                  onChange={(e) => updateItem(index, { description: e.target.value })}
                  placeholder="Deskripsi item (opsional)"
                  className="h-8 text-sm"
                />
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
          placeholder="Catatan untuk pelanggan (opsional)"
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
          {saveHandler.isPending ? "Menyimpan…" : isEdit ? "Perbarui" : "Buat"}
        </Button>
      </div>
    </form>
  );
}
