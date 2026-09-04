"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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

interface PaymentFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

type CustomerOption = { id: string; code: string; name: string; status: string };
type InvoiceOption = {
  id: string;
  invoiceNumber: string;
  customerId: string;
  totalAmount: string;
  paidAmount: string;
  status: string;
};

const PAYMENT_METHODS = [
  { value: "transfer", label: "Transfer" },
  { value: "cash", label: "Tunai" },
  { value: "bank", label: "Bank" },
];

export default function PaymentFormDialog({
  open,
  onOpenChange,
  onSaved,
}: PaymentFormDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Catat Pembayaran"
      description="Catat pembayaran yang diterima dari pelanggan atas invoice."
      className="max-w-xl"
    >
      <PaymentForm
        key="new"
        onSaved={onSaved}
        onClose={() => onOpenChange(false)}
      />
    </FormDialog>
  );
}

function useReferenceData() {
  return useQuery({
    queryKey: scopedKey(["/payment-refs", "customers", "invoices"]),
    queryFn: async () => {
      const [custRes, invRes] = await Promise.all([
        api.get<PaginatedResponse<CustomerOption>>("/customers?limit=100&sort=name:asc"),
        api.get<PaginatedResponse<InvoiceOption>>(
          "/sales-invoices?limit=100&sort=createdAt:desc",
        ),
      ]);
      return {
        customers: custRes.data,
        invoices: invRes.data,
      };
    },
  });
}

function PaymentForm({
  onSaved,
  onClose,
}: {
  onSaved: () => void;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();

  const [customerId, setCustomerId] = useState("");
  const [invoiceId, setInvoiceId] = useState("");
  const [paymentDate, setPaymentDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("transfer");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [notes, setNotes] = useState("");

  const ref = useReferenceData();
  const customerOptions = ref.data?.customers ?? [];
  const invoices = ref.data?.invoices ?? [];

  const activeCustomers = customerOptions.filter((c) => c.status === "active");
  const billableInvoices = invoices.filter(
    (inv) =>
      inv.status === "posted" ||
      inv.status === "partially_paid" ||
      inv.status === "paid",
  );
  const filteredInvoices = customerId
    ? billableInvoices.filter((inv) => inv.customerId === customerId)
    : billableInvoices;

  const saveHandler = useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      api.post("/customer-payments", data, {
        idempotencyKey: crypto.randomUUID(),
      }),
    onSuccess: () => {
      toast.success("Pembayaran dicatat");
      queryClient.invalidateQueries({ queryKey: scopedKey(["/customer-payments"]) });
      onSaved();
      onClose();
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Gagal menyimpan pembayaran");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!customerId) {
      toast.error("Pilih pelanggan");
      return;
    }
    if (!invoiceId) {
      toast.error("Pilih invoice");
      return;
    }
    if (!amount || Number(amount) <= 0) {
      toast.error("Masukkan jumlah pembayaran");
      return;
    }
    saveHandler.mutate({
      customerId,
      invoiceId: invoiceId || undefined,
      paymentDate,
      amount,
      paymentMethod,
      referenceNumber: referenceNumber || undefined,
      notes: notes || undefined,
    });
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
          <Label htmlFor="invoice" className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Invoice *
          </Label>
          <Select value={invoiceId} onValueChange={setInvoiceId}>
            <SelectTrigger id="invoice" className="h-9">
              <SelectValue placeholder="Pilih invoice" />
            </SelectTrigger>
            <SelectContent>
              {filteredInvoices.length === 0 ? (
                <div className="px-2 py-1.5 text-sm text-muted-foreground">
                  {ref.isLoading ? "Memuat…" : "Tidak ada invoice"}
                </div>
              ) : (
                filteredInvoices.map((inv) => (
                  <SelectItem key={inv.id} value={inv.id}>
                    {inv.invoiceNumber}
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="paymentDate" className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Tanggal *
          </Label>
          <Input
            id="paymentDate"
            type="date"
            value={paymentDate}
            onChange={(e) => setPaymentDate(e.target.value)}
            className="h-9 text-sm"
            required
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="amount" className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Jumlah *
          </Label>
          <Input
            id="amount"
            type="number"
            min="0"
            step="any"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0"
            className="h-9 text-sm"
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="paymentMethod" className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Metode *
          </Label>
          <Select value={paymentMethod} onValueChange={setPaymentMethod}>
            <SelectTrigger id="paymentMethod" className="h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAYMENT_METHODS.map((m) => (
                <SelectItem key={m.value} value={m.value}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="referenceNumber" className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Nomor Referensi
          </Label>
          <Input
            id="referenceNumber"
            value={referenceNumber}
            onChange={(e) => setReferenceNumber(e.target.value)}
            placeholder="TRF-20250120-001"
            className="h-9 text-sm"
          />
        </div>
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
          placeholder="Catatan pembayaran (opsional)"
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
          {saveHandler.isPending ? "Menyimpan…" : "Catat"}
        </Button>
      </div>
    </form>
  );
}