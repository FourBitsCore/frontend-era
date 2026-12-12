"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import { LoadingState, EmptyState } from "@/components/loading-state";
import { useEntityRecord } from "@/hooks/use-entity-record";
import CompanyFormDialog, { type CompanyFormValues } from "../../company-form";

export default function EditCompanyPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { data, isPending, error } = useEntityRecord<CompanyFormValues>("/companies", id);
  const back = () => router.push("/governance/companies");

  if (isPending) return <LoadingState />;
  if (error || !data) {
    return <EmptyState title="Perusahaan tidak ditemukan" description="Data gagal dimuat." />;
  }

  return (
    <FormPageProvider>
      <CompanyFormDialog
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
