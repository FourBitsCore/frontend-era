"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, TrashSimple } from "@phosphor-icons/react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { formatMoney } from "@/lib/format";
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

type AccountOption = { id: string; accountCode: string; accountName: string; isHeader: boolean };

type LineDraft = {
  key: string;
  accountId: string;
  debit: string;
  credit: string;
  description: string;
};

type JournalTarget = {
  id: string;
  journalDate: string;
  description: string;
  referenceType: string | null;
  lines: { accountId: string; debit: string | null; credit: string | null; description: string | null }[];
};

interface JournalFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
  target?: JournalTarget | null;
}

const REFERENCE_TYPES = [
  "expense",
  "sales_invoice",
  "purchase_invoice",
  "customer_payment",
  "supplier_payment",
  "adjustment",
  "transfer",
];

function newLine(): LineDraft {
  return { key: crypto.randomUUID(), accountId: "", debit: "", credit: "", description: "" };
}

export default function JournalFormDialog({ open, onOpenChange, onSaved, target }: JournalFormProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={target ? "Edit Jurnal" : "Jurnal Baru"}
      description="Setiap baris wajib memiliki debit ATAU credit. Total debit harus sama dengan total credit."
      className="max-w-3xl"
    >
      <JournalForm
        key={target?.id ?? "new"}
        target={target ?? null}
        onSaved={onSaved}
        onClose={() => onOpenChange(false)}
      />
    </FormDialog>
  );
}

function JournalForm({
  target,
  onSaved,
  onClose,
}: {
  target: JournalTarget | null;
  onSaved: () => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(target);

  const [journalDate, setJournalDate] = useState(target?.journalDate?.slice(0, 10) ?? "");
  const [description, setDescription] = useState(target?.description ?? "");
  const [referenceType, setReferenceType] = useState(target?.referenceType ?? "");
  const [referenceId, setReferenceId] = useState("");
  const [lines, setLines] = useState<LineDraft[]>(
    target
      ? target.lines.map((l) => ({
          key: crypto.randomUUID(),
          accountId: l.accountId,
          debit: l.debit ?? "",
          credit: l.credit ?? "",
          description: l.description ?? "",
        }))
      : [newLine(), newLine()],
  );

  const { data: accounts } = useQuery({
    queryKey: scopedKey(["/chart-of-accounts"]),
    queryFn: () => api.get<AccountOption[]>("/chart-of-accounts"),
  });

  const totalDebit = lines.reduce(
    (sum, l) => sum + (l.debit ? Number(l.debit) : 0),
    0,
  );
  const totalCredit = lines.reduce(
    (sum, l) => sum + (l.credit ? Number(l.credit) : 0),
    0,
  );
  const balanced = totalDebit === totalCredit && totalDebit > 0;
  const hasInvalidLine = lines.some(
    (l) => !l.accountId || (!l.debit && !l.credit) || (l.debit && l.credit),
  );

  const saveHandler = useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      isEdit && target
        ? api.patch(`/journal-entries/${target.id}`, data)
        : api.post("/journal-entries", data),
    onSuccess: () => {
      toast.success(isEdit ? "Jurnal diperbarui" : "Jurnal dibuat");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/journal-entries"]) });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menyimpan jurnal");
    },
  });

  function updateLine(key: string, patch: Partial<LineDraft>) {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }

  function removeLine(key: string) {
    if (lines.length <= 2) return;
    setLines((prev) => prev.filter((l) => l.key !== key));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    saveHandler.mutate({
      journalDate,
      description,
      referenceType: referenceType || undefined,
      referenceId: referenceId || undefined,
      lines: lines.map((l) => ({
        accountId: l.accountId,
        debit: l.debit || null,
        credit: l.credit || null,
        description: l.description || undefined,
      })),
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="journalDate" className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Tanggal Jurnal *
          </Label>
          <Input
            id="journalDate"
            type="date"
            value={journalDate}
            onChange={(e) => setJournalDate(e.target.value)}
            required
            className="h-9 text-sm"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Tipe Referensi
          </Label>
          <Select value={referenceType || "__none"} onValueChange={(v) => setReferenceType(v === "__none" ? "" : v)}>
            <SelectTrigger className="h-9 w-full">
              <SelectValue placeholder="Pilih tipe" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none">— Tanpa referensi —</SelectItem>
              {REFERENCE_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {t.replace(/_/g, " ")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="description" className="text-[11px] uppercase tracking-wide text-muted-foreground">
          Deskripsi *
        </Label>
        <Input
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
          placeholder="Pembelian ATK kantor"
          className="h-9 text-sm"
        />
      </div>
      {referenceType ? (
        <div className="flex flex-col gap-2">
          <Label htmlFor="referenceId" className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Referensi ID
          </Label>
          <Input
            id="referenceId"
            value={referenceId}
            onChange={(e) => setReferenceId(e.target.value)}
            placeholder="UUID dokumen sumber (opsional)"
            className="h-9 text-sm"
          />
        </div>
      ) : null}

      <div className="flex flex-col gap-2">
        <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">Baris Jurnal</Label>
        <div className="flex flex-col gap-2">
          {lines.map((line) => (
            <div
              key={line.key}
              className="grid grid-cols-12 items-end gap-2 rounded-lg border border-border bg-muted/20 p-2 dark:border-border"
            >
              <div className="col-span-3 flex flex-col gap-1">
                <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">Akun *</Label>
                <Select value={line.accountId} onValueChange={(v) => updateLine(line.key, { accountId: v })}>
                  <SelectTrigger className="h-8 w-full text-xs">
                    <SelectValue placeholder="Pilih akun" />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts?.filter((a) => !a.isHeader).map((a) => (
                      <SelectItem key={a.id} value={a.id} className="text-xs">
                        {a.accountCode} — {a.accountName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2 flex flex-col gap-1">
                <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">Debit</Label>
                <Input
                  type="number"
                  min="0"
                  step="any"
                  value={line.debit}
                  onChange={(e) => updateLine(line.key, { debit: e.target.value, credit: "" })}
                  placeholder="0"
                  className="h-8 text-xs"
                />
              </div>
              <div className="col-span-2 flex flex-col gap-1">
                <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">Credit</Label>
                <Input
                  type="number"
                  min="0"
                  step="any"
                  value={line.credit}
                  onChange={(e) => updateLine(line.key, { credit: e.target.value, debit: "" })}
                  placeholder="0"
                  className="h-8 text-xs"
                />
              </div>
              <div className="col-span-4 flex flex-col gap-1">
                <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">Deskripsi</Label>
                <Input
                  value={line.description}
                  onChange={(e) => updateLine(line.key, { description: e.target.value })}
                  placeholder="Keterangan baris"
                  className="h-8 text-xs"
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="col-span-1 size-8"
                onClick={() => removeLine(line.key)}
                disabled={lines.length <= 2}
                aria-label="Hapus baris"
              >
                <TrashSimple className="size-3.5" weight="light" />
              </Button>
            </div>
          ))}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-fit rounded-full"
          onClick={() => setLines((prev) => [...prev, newLine()])}
        >
          <Plus className="mr-1 size-3.5" weight="light" />
          Tambah baris
        </Button>
      </div>

      <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm dark:border-border">
        <div className="flex gap-4">
          <span className="text-xs text-muted-foreground">Debit: <span className="font-medium tabular-nums text-foreground">{formatMoney(totalDebit.toFixed(2))}</span></span>
          <span className="text-xs text-muted-foreground">Credit: <span className="font-medium tabular-nums text-foreground">{formatMoney(totalCredit.toFixed(2))}</span></span>
        </div>
        <span
          className={`text-xs font-semibold ${balanced ? "text-green-600 dark:text-green-400" : "text-amber-600 dark:text-amber-400"}`}
        >
          {balanced ? "Balance" : "Belum balance"}
        </span>
      </div>

      <div className="mt-1 flex justify-end gap-2">
        <Button type="button" variant="outline" className="rounded-full" onClick={onClose}>
          Batal
        </Button>
        <Button
          type="submit"
          disabled={
            !journalDate ||
            !description.trim() ||
            hasInvalidLine ||
            !balanced ||
            saveHandler.isPending
          }
          className="rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
        >
          {saveHandler.isPending ? "Menyimpan…" : isEdit ? "Perbarui draft" : "Simpan draft"}
        </Button>
      </div>
    </form>
  );
}