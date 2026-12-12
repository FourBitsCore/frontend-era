"use client";

import { useEntityRecord } from "@/hooks/use-entity-record";
import { formatMoney, formatDate } from "@/lib/format";
import { FormDialog } from "@/components/form-dialog";
import { LoadError } from "@/components/loading-state";
import { StatusBadge } from "@/components/status-badge";

type PaymentDetailData = {
  id: string;
  paymentNumber: string;
  supplier: { code: string; name: string } | null;
  invoice: { invoiceNumber: string } | null;
  paymentDate: string;
  amount: string;
  paymentMethod: string;
  referenceNumber: string | null;
  status: string;
};

export default function PaymentDetail({
  open,
  onOpenChange,
  id,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  id: string;
}) {
  const { data, isPending, error } = useEntityRecord<PaymentDetailData>(
    "/supplier-payments",
    id,
  );

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={data?.paymentNumber ?? "Detail Pembayaran"}
      description={data ? (data.supplier?.name ?? "Ringkasan pembayaran.") : "Ringkasan pembayaran."}
      className="max-w-lg w-[calc(100vw-1.5rem)]"
    >
      {isPending ? (
        <div className="py-10 text-center text-sm text-muted-foreground">Memuat…</div>
      ) : error || !data ? (
        <LoadError description="Gagal memuat detail pembayaran." />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={data.status} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <DetailField label="Tanggal" value={formatDate(data.paymentDate)} />
            <DetailField label="Invoice" value={data.invoice?.invoiceNumber ?? "—"} />
            <DetailField label="Metode" value={data.paymentMethod} />
            <DetailField label="Status" value={data.status} />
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
        </div>
      )}
    </FormDialog>
  );
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <span className="text-sm capitalize">{value}</span>
    </div>
  );
}
