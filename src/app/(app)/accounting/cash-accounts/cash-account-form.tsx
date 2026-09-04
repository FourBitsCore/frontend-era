"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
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

type AccountOption = {
  id: string;
  accountCode: string;
  accountName: string;
  accountType: string;
  isHeader: boolean;
};

interface CashAccountFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export default function CashAccountFormDialog({
  open,
  onOpenChange,
  onSaved,
}: CashAccountFormProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Tambah Akun Kas"
      description="Pilih akun COA untuk mengikat akun kas/bank baru."
    >
      <CashAccountForm
        key="new"
        onSaved={onSaved}
        onClose={() => onOpenChange(false)}
      />
    </FormDialog>
  );
}

function CashAccountForm({
  onSaved,
  onClose,
}: {
  onSaved: () => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();

  const [accountId, setAccountId] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [accountType, setAccountType] = useState("cash");

  const { data: accounts } = useQuery({
    queryKey: scopedKey(["/chart-of-accounts"]),
    queryFn: () => api.get<AccountOption[]>("/chart-of-accounts"),
  });

  const saveHandler = useMutation({
    mutationFn: (data: Record<string, unknown>) => api.post("/cash-accounts", data),
    onSuccess: () => {
      toast.success("Akun kas ditambahkan");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/cash-accounts"]) });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menyimpan akun kas");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    saveHandler.mutate({ accountId, code, name, accountType });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">
          Akun COA *
        </Label>
        <Select value={accountId} onValueChange={setAccountId}>
          <SelectTrigger className="h-9 w-full">
            <SelectValue placeholder="Pilih akun" />
          </SelectTrigger>
          <SelectContent>
            {accounts
              ?.filter((a) => a.accountType === "asset" && !a.isHeader)
              .map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  {a.accountCode} — {a.accountName}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Kode *" id="code" value={code} onChange={setCode} required placeholder="CASH-001" />
        <FormField label="Nama *" id="name" value={name} onChange={setName} required placeholder="Kas Kantor" />
      </div>
      <div className="flex flex-col gap-2">
        <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">
          Jenis Akun *
        </Label>
        <Select value={accountType} onValueChange={setAccountType}>
          <SelectTrigger className="h-9 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="cash">Kas (Cash)</SelectItem>
            <SelectItem value="bank">Bank</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="mt-1 flex justify-end gap-2">
        <Button type="button" variant="outline" className="rounded-full" onClick={onClose}>
          Batal
        </Button>
        <Button
          type="submit"
          disabled={!accountId || !code.trim() || !name.trim() || saveHandler.isPending}
          className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
        >
          {saveHandler.isPending ? "Menyimpan…" : "Tambah"}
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
  placeholder,
}: {
  label: string;
  id: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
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
        placeholder={placeholder}
        className="h-9 text-sm"
      />
    </div>
  );
}