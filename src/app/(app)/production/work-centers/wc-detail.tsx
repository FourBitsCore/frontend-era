"use client";

import { useEntityRecord } from "@/hooks/use-entity-record";
import { formatMoney } from "@/lib/format";
import { FormDialog } from "@/components/form-dialog";
import { LoadError } from "@/components/loading-state";
import { StatusBadge } from "@/components/status-badge";

type WorkCenterDetail = {
  id: string;
  code: string;
  name: string;
  hourlyCost: string;
  status: string;
};

export default function WorkCenterDetailDialog({
  id,
  onClose,
}: {
  id: string;
  onClose: () => void;
}) {
  const { data, isPending, error } = useEntityRecord<WorkCenterDetail>(
    "/work-centers",
    id,
  );

  return (
    <FormDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Detail Work Center"
      description={data ? `${data.code} · ${data.name}` : undefined}
      className="max-w-lg"
    >
      {isPending ? (
        <div className="py-10 text-center text-sm text-muted-foreground">Memuat…</div>
      ) : error || !data ? (
        <LoadError description="Gagal memuat detail work center." />
      ) : (
        <div className="grid grid-cols-2 gap-4 text-xs">
          <Row label="Kode" value={data.code} />
          <Row label="Nama" value={data.name} />
          <Row label="Biaya/Jam" value={formatMoney(data.hourlyCost)} />
          <div className="flex flex-col gap-1">
            <span className="text-[11px] uppercase tracking-wide text-muted-foreground">Status</span>
            <StatusBadge status={data.status} />
          </div>
        </div>
      )}
    </FormDialog>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
