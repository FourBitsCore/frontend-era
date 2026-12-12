"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import { LoadingState, EmptyState } from "@/components/loading-state";
import { useEntityRecord } from "@/hooks/use-entity-record";
import SupplierFormDialog from "../../supplier-form";

type SupplierRecord = {
  id: string;
  code: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  taxNumber: string | null;
};

export default function EditSupplierPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { data, isPending, error } = useEntityRecord<SupplierRecord>("/suppliers", id);
  const back = () => router.push("/catalog/suppliers");

  if (isPending) return <LoadingState />;
  if (error || !data) {
    return <EmptyState title="Pemasok tidak ditemukan" description="Data gagal dimuat." />;
  }

  return (
    <FormPageProvider>
      <SupplierFormDialog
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
