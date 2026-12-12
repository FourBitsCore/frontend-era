"use client";

import { useState } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { Plus, TrashSimple } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { FormDialog } from "@/components/form-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SearchableSelect } from "@/components/searchable-select";

interface CategoryOption {
  id: string;
  code: string;
  name: string;
}

interface BrandOption {
  id: string;
  name: string;
}

interface UnitOption {
  id: string;
  code: string;
  name: string;
}

interface ProductTypeOption {
  id: string;
  code: string;
  name: string;
  status: string;
}

export interface ProductValues {
  id: string;
  code: string;
  name: string;
  description: string | null;
  productType: string;
  productTypeId: string | null;
  categoryId: string | null;
  brandId: string | null;
  baseUnitId: string | null;
  trackBatch: boolean;
  trackSerial: boolean;
}

interface VariantInput {
  sku: string;
  barcode: string;
  variantName: string;
  costPrice: string;
  sellingPrice: string;
  weightGram: string;
}

interface ProductFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: ProductValues | null;
  onSaved: () => void;
}

export default function ProductFormDialog({
  open,
  onOpenChange,
  target,
  onSaved,
}: ProductFormProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={target ? "Edit Produk" : "Tambah Produk"}
      description={
        target
          ? `Perbarui data "${target.name}"`
          : "Isi data produk baru. Varian ditambahkan saat membuat produk."
      }
      className="max-w-2xl"
    >
      <ProductForm
        key={target?.id ?? "new"}
        target={target}
        onSaved={onSaved}
        onClose={() => onOpenChange(false)}
      />
    </FormDialog>
  );
}

function ProductForm({
  target,
  onSaved,
  onClose,
}: {
  target: ProductValues | null;
  onSaved: () => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(target);

  const categories = useQuery<{ data: CategoryOption[] } | CategoryOption[]>({
    queryKey: scopedKey(["/product-categories"]),
    queryFn: () => api.get("/product-categories?limit=100"),
  });

  const categoryList: CategoryOption[] = Array.isArray(categories.data)
    ? categories.data
    : (categories.data?.data ?? []);

  const brands = useQuery<{ data: BrandOption[] } | BrandOption[]>({
    queryKey: scopedKey(["/brands"]),
    queryFn: () => api.get("/brands?limit=100"),
  });

  const brandList: BrandOption[] = Array.isArray(brands.data)
    ? brands.data
    : (brands.data?.data ?? []);

  const units = useQuery<{ data: UnitOption[] } | UnitOption[]>({
    queryKey: scopedKey(["/units"]),
    queryFn: () => api.get("/units?limit=100"),
  });

  const unitList: UnitOption[] = Array.isArray(units.data)
    ? units.data
    : (units.data?.data ?? []);

  const productTypes = useQuery<{ data: ProductTypeOption[] } | ProductTypeOption[]>({
    queryKey: scopedKey(["/product-types"]),
    queryFn: () => api.get("/product-types?status=active&limit=100"),
  });

  const productTypeList: ProductTypeOption[] = (
    Array.isArray(productTypes.data) ? productTypes.data : (productTypes.data?.data ?? [])
  ).filter((t) => t.status === "active");

  const selectedProductTypeId =
    target?.productTypeId ??
    productTypeList.find((t) => t.code === target?.productType)?.id ??
    "";

  const [code, setCode] = useState(target?.code ?? "");
  const [name, setName] = useState(target?.name ?? "");
  const [description, setDescription] = useState(target?.description ?? "");
  const [productTypeId, setProductTypeId] = useState(selectedProductTypeId);
  const [categoryId, setCategoryId] = useState(target?.categoryId ?? "");
  const [brandId, setBrandId] = useState(target?.brandId ?? "");
  const [baseUnitId, setBaseUnitId] = useState(target?.baseUnitId ?? "");
  const [trackBatch, setTrackBatch] = useState(target?.trackBatch ?? false);
  const [trackSerial, setTrackSerial] = useState(target?.trackSerial ?? false);

  const [variants, setVariants] = useState<VariantInput[]>([
    { sku: "", barcode: "", variantName: "", costPrice: "0", sellingPrice: "0", weightGram: "" },
  ]);

  const saveHandler = useMutation({
    mutationFn: (data: Record<string, unknown>) => {
      if (isEdit && target) {
        return api.patch(`/products/${target.id}`, data);
      }
      return api.post("/products", data);
    },
    onSuccess: () => {
      toast.success(isEdit ? "Produk diperbarui" : "Produk ditambahkan");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/products"]) });
      queryClient.invalidateQueries({ queryKey: scopedKey(["/product-categories"]) });
      queryClient.invalidateQueries({ queryKey: scopedKey(["/brands"]) });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menyimpan produk");
    },
  });

  function updateVariant(index: number, field: keyof VariantInput, value: string) {
    setVariants((prev) =>
      prev.map((v, i) => (i === index ? { ...v, [field]: value } : v)),
    );
  }

  function addVariant() {
    setVariants((prev) => [
      ...prev,
      { sku: "", barcode: "", variantName: "", costPrice: "0", sellingPrice: "0", weightGram: "" },
    ]);
  }

  function removeVariant(index: number) {
    setVariants((prev) => prev.filter((_, i) => i !== index));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isEdit) {
      saveHandler.mutate({
        name,
        description: description || undefined,
        categoryId: categoryId || undefined,
        brandId: brandId || undefined,
        trackBatch,
        trackSerial,
      });
      return;
    }

    const cleanVariants = variants
      .map((v) => ({
        sku: v.sku.trim(),
        barcode: v.barcode.trim() || undefined,
        variantName: v.variantName.trim() || undefined,
        costPrice: v.costPrice || "0",
        sellingPrice: v.sellingPrice || "0",
        weightGram: v.weightGram.trim() || undefined,
      }))
      .filter((v) => v.sku);

    const payload: Record<string, unknown> = {
      code,
      name,
      description: description || undefined,
      productTypeId: productTypeId || undefined,
      productType: productTypeList.find((t) => t.id === productTypeId)?.code || undefined,
      categoryId: categoryId || undefined,
      brandId: brandId || undefined,
      baseUnitId: baseUnitId || undefined,
      trackBatch,
      trackSerial,
      variants: cleanVariants.length ? cleanVariants : undefined,
    };

    saveHandler.mutate(payload);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Kode *" id="code" value={code} onChange={setCode} required disabled={isEdit} placeholder="PRD-001" />
        <FormField label="Nama *" id="name" value={name} onChange={setName} required placeholder="Smartphone Galaxy X" />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="description" className="text-[11px] uppercase tracking-wide text-muted-foreground">
          Deskripsi
        </Label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Deskripsi singkat produk"
          className="min-h-16 text-sm"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Tipe Produk *
          </Label>
          <SearchableSelect
            options={productTypeList.map((t) => ({
              value: t.id,
              label: t.name,
              search: `${t.code} ${t.name}`,
            }))}
            value={productTypeId}
            onValueChange={setProductTypeId}
            placeholder="Pilih tipe"
            searchPlaceholder="Cari tipe produk…"
            disabled={isEdit}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Base Unit *
          </Label>
          <SearchableSelect
            options={unitList.map((u) => ({
              value: u.id,
              label: `${u.code} · ${u.name}`,
              search: `${u.code} ${u.name}`,
            }))}
            value={baseUnitId}
            onValueChange={setBaseUnitId}
            placeholder="Pilih unit"
            searchPlaceholder="Cari unit…"
            disabled={isEdit}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Kategori
          </Label>
          <SearchableSelect
            options={categoryList.map((c) => ({
              value: c.id,
              label: `${c.code} · ${c.name}`,
              search: `${c.code} ${c.name}`,
            }))}
            value={categoryId}
            onValueChange={setCategoryId}
            placeholder="Pilih kategori"
            searchPlaceholder="Cari kategori…"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Brand
          </Label>
          <SearchableSelect
            options={brandList.map((b) => ({
              value: b.id,
              label: b.name,
              search: b.name,
            }))}
            value={brandId}
            onValueChange={setBrandId}
            placeholder="Pilih brand"
            searchPlaceholder="Cari brand…"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-4">
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={trackBatch}
            onChange={(e) => setTrackBatch(e.target.checked)}
            className="size-4"
          />
          Track Batch
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={trackSerial}
            onChange={(e) => setTrackSerial(e.target.checked)}
            className="size-4"
          />
          Track Serial
        </label>
      </div>

      {!isEdit ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Varian
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={addVariant}
            >
              <Plus className="size-3.5" weight="light" />
              Tambah varian
            </Button>
          </div>
          {variants.map((v, index) => (
            <VariantRow
              key={index}
              variant={v}
              index={index}
              onUpdate={updateVariant}
              onRemove={removeVariant}
            />
          ))}
        </div>
      ) : null}

      <div className="mt-1 flex justify-end gap-2">
        <Button type="button" variant="outline" className="rounded-full" onClick={onClose}>
          Batal
        </Button>
        <Button
          type="submit"
          disabled={!code.trim() || !name.trim() || !baseUnitId.trim() || saveHandler.isPending}
          className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
        >
          {saveHandler.isPending ? "Menyimpan…" : isEdit ? "Perbarui" : "Tambah"}
        </Button>
      </div>
    </form>
  );
}

function VariantRow({
  variant,
  index,
  onUpdate,
  onRemove,
}: {
  variant: VariantInput;
  index: number;
  onUpdate: (index: number, field: keyof VariantInput, value: string) => void;
  onRemove: (index: number) => void;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border p-3 dark:border-border">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <FormField label="SKU" id={`sku-${index}`} value={variant.sku} onChange={(v) => onUpdate(index, "sku", v)} required placeholder="GLX-BLK-128" />
        <FormField label="Nama Varian" id={`variantName-${index}`} value={variant.variantName} onChange={(v) => onUpdate(index, "variantName", v)} placeholder="Black 128GB" />
      </div>
      <FormField label="Barcode" id={`barcode-${index}`} value={variant.barcode} onChange={(v) => onUpdate(index, "barcode", v)} placeholder="8901234567890" />
      <div className="grid grid-cols-3 gap-3">
        <FormField label="Cost" id={`cost-${index}`} value={variant.costPrice} onChange={(v) => onUpdate(index, "costPrice", v)} placeholder="3500000" />
        <FormField label="Harga Jual" id={`selling-${index}`} value={variant.sellingPrice} onChange={(v) => onUpdate(index, "sellingPrice", v)} placeholder="5999000" />
        <FormField label="Berat (g)" id={`weight-${index}`} value={variant.weightGram} onChange={(v) => onUpdate(index, "weightGram", v)} placeholder="180" />
      </div>
      {index > 0 ? (
        <div className="flex justify-end">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="rounded-full text-destructive hover:text-destructive"
            onClick={() => onRemove(index)}
          >
            <TrashSimple className="size-3.5" weight="light" />
            Hapus varian
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function FormField({
  label,
  id,
  type = "text",
  value,
  onChange,
  required,
  disabled,
  placeholder,
}: {
  label: string;
  id: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id} className="text-[11px] uppercase tracking-wide text-muted-foreground">
        {label}
      </Label>
      <Input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        disabled={disabled}
        placeholder={placeholder}
        className="h-9 text-sm"
      />
    </div>
  );
}
