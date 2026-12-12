"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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

export interface CategoryFormValues {
  id: string;
  code: string;
  name: string;
  parentId: string | null;
}

interface CategoryOption {
  id: string;
  code: string;
  name: string;
  parentId: string | null;
}

interface CategoryFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: CategoryFormValues | null;
  categories: CategoryOption[];
  onSaved: () => void;
}

export default function CategoryFormDialog({
  open,
  onOpenChange,
  target,
  categories,
  onSaved,
}: CategoryFormProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={target ? "Edit Kategori" : "Tambah Kategori"}
      description={
        target
          ? `Perbarui kategori "${target.name}"`
          : "Isi data kategori baru. Induk opsional untuk hierarki."
      }
    >
      <CategoryForm
        key={target?.id ?? "new"}
        target={target}
        categories={categories}
        onSaved={onSaved}
        onClose={() => onOpenChange(false)}
      />
    </FormDialog>
  );
}

function CategoryForm({
  target,
  categories,
  onSaved,
  onClose,
}: {
  target: CategoryFormValues | null;
  categories: CategoryOption[];
  onSaved: () => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(target);

  const [code, setCode] = useState(target?.code ?? "");
  const [name, setName] = useState(target?.name ?? "");
  const [parentId, setParentId] = useState(target?.parentId ?? "");

  const eligibleParents = isEdit
    ? categories.filter((c) => c.id !== target?.id)
    : categories;

  const saveHandler = useMutation({
    mutationFn: (data: Record<string, unknown>) => {
      if (isEdit && target) {
        return api.patch(`/product-categories/${target.id}`, data);
      }
      return api.post("/product-categories", data);
    },
    onSuccess: () => {
      toast.success(isEdit ? "Kategori diperbarui" : "Kategori ditambahkan");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/product-categories"]) });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menyimpan kategori");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const effectiveParentId =
      parentId && parentId !== "__none" ? parentId : undefined;

    if (isEdit) {
      saveHandler.mutate({
        name,
        parentId: effectiveParentId ?? null,
      });
      return;
    }

    saveHandler.mutate({
      code,
      name,
      parentId: effectiveParentId,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Kode *" id="code" value={code} onChange={setCode} required disabled={isEdit} placeholder="ELEC" />
        <div className="flex flex-col gap-2">
          <Label htmlFor="parentId" className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Induk
          </Label>
          <Select value={parentId} onValueChange={setParentId}>
            <SelectTrigger id="parentId" className="h-9 w-full">
              <SelectValue placeholder="Tanpa induk" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none">Tanpa induk</SelectItem>
              {eligibleParents.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.code} · {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <FormField label="Nama *" id="name" value={name} onChange={setName} required placeholder="Electronics" />
      <div className="mt-1 flex justify-end gap-2">
        <Button type="button" variant="outline" className="rounded-full" onClick={onClose}>
          Batal
        </Button>
        <Button
          type="submit"
          disabled={!code.trim() || !name.trim() || saveHandler.isPending}
          className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
        >
          {saveHandler.isPending ? "Menyimpan…" : isEdit ? "Perbarui" : "Tambah"}
        </Button>
      </div>
    </form>
  );
}

function FormField({
  label,
  id,
  value,
  onChange,
  required,
  disabled,
  placeholder,
}: {
  label: string;
  id: string;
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
