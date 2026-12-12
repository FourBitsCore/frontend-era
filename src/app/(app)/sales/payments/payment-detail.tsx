"use client";

import { useEntityRecord } from "@/hooks/use-entity-record";
import { FormDialog } from "@/components/form-dialog";
import { LoadError } from "@/components/loading-state";
import { StatusBadge } from "@/components/status-badge";
import { formatMoney, formatDate } from "@/lib/format";

interface PaymentDetailData {
  id: string;
  paymentNumber: string;
  customer: { id: string; name: string; code: string } | null;
  invoice: { id: string; invoiceNumber: string } | null;
  paymentDate: string;
  amount: string;
  paymentMethod: string;
  referenceNumber: string | null;
  notes?: string | null;
  status: string;
}

export default function PaymentDetail({
  id,
  onClose,
}: {
  id: string;
  onClose: () => void;
}) {
  const { data, isPending, error } = useEntityRecord<PaymentDetailData>(
    "/customer-payments",
    id,
  );

  return (
    <FormDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={data?.paymentNumber ?? "Pembayaran"}
      description={data?.customer ? data.customer.name : undefined}
      className="max-w-lg"
    >
      {isPending ? (
        <div className="py-10 text-center text-sm text-muted-foreground">Memuat detail…</div>
      ) : error || !data ? (
        <LoadError description="Gagal memuat detail pembayaran." />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            <DetailField label="Tanggal" value={formatDate(data.paymentDate)} />
            <DetailField label="Invoice" value={data.invoice?.invoiceNumber ?? "—"} />
            <DetailField label="Metode" value={data.paymentMethod} />
            <div className="flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Status</span>
              <StatusBadge status={data.status} />
            </div>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border px-4 py-3 dark:border-border">
            <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Jumlah
            </span>
            <span className="font-mono text-sm font-medium tabular-nums">
              {formatMoney(data.amount)}
            </span>
          </div>
          {data.referenceNumber ? (
            <div className="flex items-center justify-between rounded-lg border border-border px-4 py-3 dark:border-border">
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                Referensi
              </span>
              <span className="font-mono text-xs">{data.referenceNumber}</span>
            </div>
          ) : null}
          {data.notes ? (
            <p className="text-xs text-muted-foreground">{data.notes}</p>
          ) : null}
        </div>
      )}
    </FormDialog>
  );
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</span>
      <span className="text-sm capitalize">{value}</span>
    </div>
  );
}
