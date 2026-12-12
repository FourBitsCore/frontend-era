"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import { LoadingState, EmptyState } from "@/components/loading-state";
import { useEntityRecord } from "@/hooks/use-entity-record";
import CustomerFormDialog from "../../customer-form";

type CustomerRecord = {
  id: string;
  code: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  taxNumber: string | null;
  creditLimit: string;
};

export default function EditCustomerPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { data, isPending, error } = useEntityRecord<CustomerRecord>("/customers", id);
  const back = () => router.push("/catalog/customers");

  if (isPending) return <LoadingState />;
  if (error || !data) {
    return <EmptyState title="Pelanggan tidak ditemukan" description="Data gagal dimuat." />;
  }

  return (
    <FormPageProvider>
      <CustomerFormDialog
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
