"use client";

import { useEntityRecord } from "@/hooks/use-entity-record";
import { formatMoney, formatDate, formatQuantity } from "@/lib/format";
import { FormDialog } from "@/components/form-dialog";
import { LoadError } from "@/components/loading-state";
import { StatusBadge } from "@/components/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type InvoiceItem = {
  id: string;
  variant: { id: string; sku: string; variantName: string } | null;
  quantity: string;
  unitPrice: string;
  discountAmount: string;
  tax: { id: string; name: string; rate: string } | null;
};

type InvoicePayment = {
  id: string;
  paymentNumber: string;
  paymentDate: string;
  amount: string;
  paymentMethod: string;
  status: string;
};

type InvoiceDetailData = {
  id: string;
  invoiceNumber: string;
  supplier: { code: string; name: string } | null;
  purchaseOrder: { orderNumber: string } | null;
  supplierInvoiceNumber: string | null;
  invoiceDate: string;
  dueDate: string | null;
  status: string;
  subtotal: string;
  discountTotal: string;
  taxTotal: string;
  totalAmount: string;
  paidAmount: string;
  items: InvoiceItem[];
  supplierPayments: InvoicePayment[];
};

export default function InvoiceDetail({
  open,
  onOpenChange,
  id,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  id: string;
}) {
  const { data, isPending, error } = useEntityRecord<InvoiceDetailData>(
    "/purchase-invoices",
    id,
  );

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={data?.invoiceNumber ?? "Detail Invoice"}
      description="Ringkasan purchase invoice."
      className="max-w-3xl w-[calc(100vw-1.5rem)]"
    >
      {isPending ? (
        <div className="py-10 text-center text-sm text-muted-foreground">Memuat…</div>
      ) : error || !data ? (
        <LoadError description="Gagal memuat detail invoice." />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <DetailField label="Tanggal" value={formatDate(data.invoiceDate)} />
            <DetailField
              label="Jatuh Tempo"
              value={data.dueDate ? formatDate(data.dueDate) : "—"}
            />
            <DetailField
              label="Purchase Order"
              value={data.purchaseOrder?.orderNumber ?? "—"}
            />
            <DetailField
              label="Nomor Supplier"
              value={data.supplierInvoiceNumber ?? "—"}
            />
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
                {data.items.map((item) => {
                  const price = Number(item.unitPrice);
                  const qty = Number(item.quantity);
                  const disc = Number(item.discountAmount);
                  const subtotal = String(price * qty - disc);
                  return (
                    <TableRow key={item.id}>
                      <TableCell className="text-xs">
                        <span className="font-medium">
                          {item.variant?.variantName ?? "—"}
                        </span>
                        {item.tax ? (
                          <span className="ml-2 text-[10px] text-muted-foreground">
                            +{item.tax.name} ({item.tax.rate}%)
                          </span>
                        ) : null}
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
                        {formatMoney(subtotal)}
                      </TableCell>
                    </TableRow>
                  );
                })}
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
              <span className="tabular-nums">-{formatMoney(data.discountTotal)}</span>
            </div>
            <div className="flex w-full max-w-56 justify-between text-xs text-muted-foreground">
              <span>Pajak</span>
              <span className="tabular-nums">{formatMoney(data.taxTotal)}</span>
            </div>
            <div className="mt-1 flex w-full max-w-56 justify-between border-t border-border pt-2 font-medium dark:border-border">
              <span>Total</span>
              <span className="tabular-nums">{formatMoney(data.totalAmount)}</span>
            </div>
          </div>

          {data.supplierPayments && data.supplierPayments.length > 0 ? (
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
                  {data.supplierPayments.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-mono text-xs">{p.paymentNumber}</TableCell>
                      <TableCell className="text-xs tabular-nums">
                        {formatDate(p.paymentDate)}
                      </TableCell>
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
