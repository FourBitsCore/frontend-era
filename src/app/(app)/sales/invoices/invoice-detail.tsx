"use client";

import { useEntityRecord } from "@/hooks/use-entity-record";
import { FormDialog } from "@/components/form-dialog";
import { LoadError } from "@/components/loading-state";
import { StatusBadge } from "@/components/status-badge";
import { formatMoney, formatQuantity, formatDate } from "@/lib/format";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface InvoiceItem {
  id: string;
  variant: { id: string; sku: string; variantName: string } | null;
  quantity: string;
  unitPrice: string;
  discountAmount: string;
  lineTotal: string;
}

interface InvoicePayment {
  id: string;
  paymentNumber: string;
  paymentDate: string;
  amount: string;
  paymentMethod: string;
  status: string;
}

interface InvoiceDetailData {
  id: string;
  invoiceNumber: string;
  customer: { id: string; name: string; code: string } | null;
  branch?: { id: string; name: string } | null;
  salesOrder?: { id: string; orderNumber: string } | null;
  invoiceDate: string;
  dueDate: string | null;
  notes?: string | null;
  subtotal: string;
  discountAmount: string;
  taxAmount: string;
  totalAmount: string;
  paidAmount: string;
  status: string;
  items: InvoiceItem[];
  customerPayments?: InvoicePayment[];
}

export default function InvoiceDetail({
  id,
  onClose,
}: {
  id: string;
  onClose: () => void;
}) {
  const { data, isPending, error } = useEntityRecord<InvoiceDetailData>(
    "/sales-invoices",
    id,
  );

  return (
    <FormDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={data?.invoiceNumber ?? "Invoice"}
      description={data?.customer ? data.customer.name : undefined}
      className="max-w-3xl"
    >
      {isPending ? (
        <div className="py-10 text-center text-sm text-muted-foreground">Memuat detail…</div>
      ) : error || !data ? (
        <LoadError description="Gagal memuat detail invoice." />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <DetailField label="Tanggal" value={formatDate(data.invoiceDate)} />
            <DetailField label="Jatuh Tempo" value={data.dueDate ? formatDate(data.dueDate) : "—"} />
            <DetailField label="Cabang" value={data.branch?.name ?? "—"} />
            <DetailField label="Sales Order" value={data.salesOrder?.orderNumber ?? "—"} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Status</span>
            <StatusBadge status={data.status} />
          </div>
          <div className="overflow-hidden rounded-lg border border-border dark:border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produk</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Harga</TableHead>
                  <TableHead className="text-right">Diskon</TableHead>
                  <TableHead className="text-right">Subtotal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="text-xs">
                      <span className="font-medium">{item.variant?.variantName ?? "—"}</span>
                    </TableCell>
                    <TableCell className="text-right text-xs tabular-nums">
                      {formatQuantity(item.quantity)}
                    </TableCell>
                    <TableCell className="text-right text-xs tabular-nums">
                      {formatMoney(item.unitPrice)}
                    </TableCell>
                    <TableCell className="text-right text-xs tabular-nums">
                      {formatMoney(item.discountAmount)}
                    </TableCell>
                    <TableCell className="text-right text-xs tabular-nums">
                      {formatMoney(item.lineTotal)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="flex flex-col items-end gap-1 text-sm">
            <div className="flex w-full max-w-56 justify-between text-xs text-muted-foreground">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatMoney(data.subtotal)}</span>
            </div>
            <div className="flex w-full max-w-56 justify-between text-xs text-muted-foreground">
              <span>Diskon</span>
              <span className="tabular-nums">-{formatMoney(data.discountAmount)}</span>
            </div>
            <div className="flex w-full max-w-56 justify-between text-xs text-muted-foreground">
              <span>Pajak</span>
              <span className="tabular-nums">{formatMoney(data.taxAmount)}</span>
            </div>
            <div className="mt-1 flex w-full max-w-56 justify-between border-t border-border pt-2 font-medium dark:border-border">
              <span>Total</span>
              <span className="tabular-nums">{formatMoney(data.totalAmount)}</span>
            </div>
            <div className="flex w-full max-w-56 justify-between text-xs text-muted-foreground">
              <span>Dibayar</span>
              <span className="tabular-nums">{formatMoney(data.paidAmount)}</span>
            </div>
          </div>

          {data.customerPayments && data.customerPayments.length > 0 ? (
            <div className="overflow-hidden rounded-lg border border-border dark:border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Pembayaran</TableHead>
                    <TableHead>Tanggal</TableHead>
                    <TableHead>Metode</TableHead>
                    <TableHead className="text-right">Jumlah</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.customerPayments.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-mono text-xs">{p.paymentNumber}</TableCell>
                      <TableCell className="text-xs tabular-nums">{formatDate(p.paymentDate)}</TableCell>
                      <TableCell className="text-xs capitalize">{p.paymentMethod}</TableCell>
                      <TableCell className="text-right text-xs tabular-nums">
                        {formatMoney(p.amount)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={p.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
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
