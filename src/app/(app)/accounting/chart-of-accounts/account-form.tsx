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
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type AccountOption = { id: string; accountCode: string; accountName: string };

interface AccountFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: {
    id: string;
    accountCode: string;
    accountName: string;
    accountType: string;
    parentId: string | null;
    isHeader: boolean;
  } | null;
  parentAccounts: AccountOption[];
  onSaved: () => void;
}

const ACCOUNT_TYPES = [
  { value: "asset", label: "Asset" },
  { value: "liability", label: "Liability" },
  { value: "equity", label: "Equity" },
  { value: "revenue", label: "Revenue" },
  { value: "expense", label: "Expense" },
  { value: "cost_of_goods_sold", label: "COGS" },
];

export default function AccountFormDialog({
  open,
  onOpenChange,
  target,
  parentAccounts,
  onSaved,
}: AccountFormProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={target ? "Edit Akun" : "Tambah Akun"}
      description={
        target
          ? `Perbarui data "${target.accountName}"`
          : "Isi data akun baru. Kode harus unik dalam perusahaan."
      }
    >
      <AccountForm
        key={target?.id ?? "new"}
        target={target}
        parentAccounts={parentAccounts}
        onSaved={onSaved}
        onClose={() => onOpenChange(false)}
      />
    </FormDialog>
  );
}

function AccountForm({
  target,
  parentAccounts,
  onSaved,
  onClose,
}: {
  target: AccountFormProps["target"];
  parentAccounts: AccountOption[];
  onSaved: () => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(target);

  const [accountCode, setAccountCode] = useState(target?.accountCode ?? "");
  const [accountName, setAccountName] = useState(target?.accountName ?? "");
  const [accountType, setAccountType] = useState(target?.accountType ?? "asset");
  const [parentId, setParentId] = useState(target?.parentId ?? "");
  const [isHeader, setIsHeader] = useState(target?.isHeader ?? false);

  const saveHandler = useMutation({
    mutationFn: (data: Record<string, unknown>) => {
      if (isEdit && target) {
        return api.patch(`/chart-of-accounts/${target.id}`, data);
      }
      return api.post("/chart-of-accounts", data);
    },
    onSuccess: () => {
      toast.success(isEdit ? "Akun diperbarui" : "Akun ditambahkan");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/chart-of-accounts"]) });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menyimpan akun");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    saveHandler.mutate({
      accountCode,
      accountName,
      accountType,
      parentId: parentId || undefined,
      isHeader,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Kode *" id="accountCode" value={accountCode} onChange={setAccountCode} required disabled={isEdit} placeholder="1-1100" />
        <FormField label="Nama *" id="accountName" value={accountName} onChange={setAccountName} required placeholder="Kas Tunai" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">Jenis Akun *</Label>
          <Select value={accountType} onValueChange={setAccountType}>
            <SelectTrigger className="h-9 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ACCOUNT_TYPES.map((t) => (
                <SelectItem key={t.value} value={t.value}>
                  {t.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">Header Akun</Label>
          <Select value={parentId || "__none"} onValueChange={(v) => setParentId(v === "__none" ? "" : v)}>
            <SelectTrigger className="h-9 w-full">
              <SelectValue placeholder="Pilih header" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none">— Tanpa header —</SelectItem>
              {parentAccounts.map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  {a.accountCode} — {a.accountName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Checkbox
          id="isHeader"
          checked={isHeader}
          onCheckedChange={(v) => setIsHeader(v === true)}
        />
        <Label htmlFor="isHeader" className="text-sm">
          Header (akun induk)
        </Label>
      </div>
      <div className="mt-1 flex justify-end gap-2">
        <Button type="button" variant="outline" className="rounded-full" onClick={onClose}>
          Batal
        </Button>
        <Button
          type="submit"
          disabled={!accountCode.trim() || !accountName.trim() || saveHandler.isPending}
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
