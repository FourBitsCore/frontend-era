"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import { LoadingState, EmptyState } from "@/components/loading-state";
import { useEntityRecord } from "@/hooks/use-entity-record";
import TaxFormDialog from "../../tax-form";

type TaxRecord = {
  id: string;
  code: string;
  name: string;
  rate: string;
  isInclusive: boolean;
};

export default function EditTaxPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { data, isPending, error } = useEntityRecord<TaxRecord>("/taxes", id, {
    getById: false,
  });
  const back = () => router.push("/catalog/taxes");

  if (isPending) return <LoadingState />;
  if (error || !data) {
    return <EmptyState title="Pajak tidak ditemukan" description="Data gagal dimuat." />;
  }

  return (
    <FormPageProvider>
      <TaxFormDialog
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
