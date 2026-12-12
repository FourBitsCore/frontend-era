"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import { LoadingState, EmptyState } from "@/components/loading-state";
import { useEntityRecord } from "@/hooks/use-entity-record";
import PriceListFormDialog from "../../price-list-form";

type PriceListRecord = {
  id: string;
  code: string;
  name: string;
  currencyCode: string;
};

export default function EditPriceListPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { data, isPending, error } = useEntityRecord<PriceListRecord>(
    "/price-lists",
    id,
  );
  const back = () => router.push("/catalog/price-lists");

  if (isPending) return <LoadingState />;
  if (error || !data) {
    return <EmptyState title="Daftar harga tidak ditemukan" description="Data gagal dimuat." />;
  }

  return (
    <FormPageProvider>
      <PriceListFormDialog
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
