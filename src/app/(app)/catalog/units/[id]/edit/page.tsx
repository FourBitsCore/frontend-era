"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import { LoadingState, EmptyState } from "@/components/loading-state";
import { useEntityRecord } from "@/hooks/use-entity-record";
import UnitFormDialog from "../../unit-form";

type UnitRecord = {
  id: string;
  code: string;
  name: string;
  decimalPlaces: number;
};

export default function EditUnitPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { data, isPending, error } = useEntityRecord<UnitRecord>("/units", id);
  const back = () => router.push("/catalog/units");

  if (isPending) return <LoadingState />;
  if (error || !data) {
    return <EmptyState title="Unit tidak ditemukan" description="Data gagal dimuat." />;
  }

  return (
    <FormPageProvider>
      <UnitFormDialog
        open
        onOpenChange={(open) => {
          if (!open) back();
        }}
        target={data}
        onSaved={() => {}}
      />
    </FormPageProvider>
  );
}
