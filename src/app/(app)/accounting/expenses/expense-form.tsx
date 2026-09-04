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
type BranchOption = { id: string; name: string };

interface ExpenseFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export default function ExpenseFormDialog({ open, onOpenChange, onSaved }: ExpenseFormProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Tambah Pengeluaran"
      description="Catat pengeluaran operasional baru. Posting akan membuat jurnal ke akun beban dan kas."
    >
      <ExpenseForm
        key="new"
        onSaved={onSaved}
        onClose={() => onOpenChange(false)}
      />
    </FormDialog>
  );
}

function ExpenseForm({
  onSaved,
  onClose,
}: {
  onSaved: () => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();

  const [accountId, setAccountId] = useState("");
  const [branchId, setBranchId] = useState("");
  const [expenseDate, setExpenseDate] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");

  const { data: accounts } = useQuery({
    queryKey: scopedKey(["/chart-of-accounts"]),
    queryFn: () => api.get<AccountOption[]>("/chart-of-accounts"),
  });

  const { data: branches } = useQuery({
    queryKey: scopedKey(["/branches"]),
    queryFn: () => api.get<BranchOption[]>("/branches"),
  });

  const saveHandler = useMutation({
    mutationFn: (data: Record<string, unknown>) => api.post("/expenses", data),
    onSuccess: () => {
      toast.success("Pengeluaran dibuat");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/expenses"]) });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menyimpan pengeluaran");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    saveHandler.mutate({
      accountId,
      branchId: branchId || undefined,
      expenseDate,
      description,
      amount,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Akun Beban *
          </Label>
          <Select value={accountId} onValueChange={setAccountId}>
            <SelectTrigger className="h-9 w-full">
              <SelectValue placeholder="Pilih akun" />
            </SelectTrigger>
            <SelectContent>
              {accounts
                ?.filter((a) => a.accountType === "expense" && !a.isHeader)
                .map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.accountCode} — {a.accountName}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Cabang
          </Label>
          <Select value={branchId || "__none"} onValueChange={(v) => setBranchId(v === "__none" ? "" : v)}>
            <SelectTrigger className="h-9 w-full">
              <SelectValue placeholder="Pilih cabang" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none">— Tanpa cabang —</SelectItem>
              {branches?.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <FormField label="Tanggal *" id="expenseDate" type="date" value={expenseDate} onChange={setExpenseDate} required />
      <FormField label="Deskripsi *" id="description" value={description} onChange={setDescription} required placeholder="Pembelian ATK kantor" />
      <FormField label="Jumlah (IDR) *" id="amount" type="number" value={amount} onChange={setAmount} required placeholder="500000" inputProps={{ min: "0", step: "any" }} />
      <div className="mt-1 flex justify-end gap-2">
        <Button type="button" variant="outline" className="rounded-full" onClick={onClose}>
          Batal
        </Button>
        <Button
          type="submit"
          disabled={!accountId || !expenseDate || !description.trim() || !amount || saveHandler.isPending}
          className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
        >
          {saveHandler.isPending ? "Menyimpan…" : "Simpan draft"}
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
  inputProps,
}: {
  label: string;
  id: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  placeholder?: string;
  inputProps?: React.InputHTMLAttributes<HTMLInputElement>;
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
        {...inputProps}
        className="h-9 text-sm"
      />
    </div>
  );
}