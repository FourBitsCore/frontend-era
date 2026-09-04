"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { formatDate, formatMoney } from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SkeletonRows } from "@/components/loading-state";

type JournalLine = {
  id: string;
  accountId: string;
  accountCode: string;
  accountName: string;
  debit: string | null;
  credit: string | null;
  description: string | null;
};

type JournalDetail = {
  id: string;
  journalDate: string;
  description: string;
  referenceType: string | null;
  status: string;
  lines: JournalLine[];
  fiscalPeriod?: { name?: string } | null;
};

export default function JournalDetailDialog({
  open,
  onOpenChange,
  journalId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  journalId: string;
}) {
  const { data, isPending } = useQuery({
    queryKey: scopedKey(["/journal-entries", journalId]),
    queryFn: () => api.get<JournalDetail>(`/journal-entries/${journalId}`),
    enabled: open,
  });

  const totalDebit = (data?.lines ?? []).reduce(
    (sum, l) => sum + (l.debit ? Number(l.debit) : 0),
    0,
  );
  const totalCredit = (data?.lines ?? []).reduce(
    (sum, l) => sum + (l.credit ? Number(l.credit) : 0),
    0,
  );
  const balanced = totalDebit === totalCredit;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base">Detail Jurnal</DialogTitle>
          <DialogDescription className="flex flex-wrap items-center gap-2">
            {formatDate(data?.journalDate)}
            <StatusBadge status={data?.status ?? ""} />
            {data?.fiscalPeriod?.name ? (
              <span className="text-xs text-muted-foreground">· {data.fiscalPeriod.name}</span>
            ) : null}
          </DialogDescription>
        </DialogHeader>

        {isPending ? (
          <SkeletonRows count={4} />
        ) : !data ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Gagal memuat detail jurnal.</p>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1 rounded-lg bg-muted/20 p-3">
              <p className="text-sm font-medium">{data.description}</p>
              {data.referenceType ? (
                <p className="text-xs text-muted-foreground">
                  Referensi: {data.referenceType.replace(/_/g, " ")}
                </p>
              ) : null}
            </div>

            <div className="overflow-hidden rounded-xl border border-black/5 dark:border-white/[0.08]">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-black/5 dark:border-white/[0.08]">
                    <th className="px-3 py-2 text-[11px] uppercase tracking-wide text-muted-foreground">Akun</th>
                    <th className="px-3 py-2 text-right text-[11px] uppercase tracking-wide text-muted-foreground">Debit</th>
                    <th className="px-3 py-2 text-right text-[11px] uppercase tracking-wide text-muted-foreground">Credit</th>
                    <th className="px-3 py-2 text-[11px] uppercase tracking-wide text-muted-foreground">Deskripsi</th>
                  </tr>
                </thead>
                <tbody>
                  {data.lines.map((line) => (
                    <tr key={line.id} className="border-b border-black/5 last:border-0 dark:border-white/[0.08]">
                      <td className="px-3 py-2">
                        <span className="font-mono text-xs text-muted-foreground">{line.accountCode}</span>{" "}
                        <span className="text-xs font-medium">{line.accountName}</span>
                      </td>
                      <td className="px-3 py-2 text-right text-xs tabular-nums">
                        {line.debit ? formatMoney(line.debit) : ""}
                      </td>
                      <td className="px-3 py-2 text-right text-xs tabular-nums">
                        {line.credit ? formatMoney(line.credit) : ""}
                      </td>
                      <td className="px-3 py-2 text-xs text-muted-foreground">{line.description ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-black/5 bg-muted/20 dark:border-white/[0.08]">
                    <td className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Total</td>
                    <td className="px-3 py-2 text-right text-sm font-semibold tabular-nums">{formatMoney(totalDebit.toFixed(2))}</td>
                    <td className="px-3 py-2 text-right text-sm font-semibold tabular-nums">{formatMoney(totalCredit.toFixed(2))}</td>
                    <td className="px-3 py-2" />
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="flex items-center justify-end gap-2">
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${balanced ? "bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300" : "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300"}`}
              >
                {balanced ? "Balance" : "Tidak balance"}
              </span>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}