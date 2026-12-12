"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import { LoadingState, EmptyState } from "@/components/loading-state";
import { useEntityRecord } from "@/hooks/use-entity-record";
import BrandFormDialog from "../../brand-form";

type BrandRecord = { id: string; name: string };

export default function EditBrandPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { data, isPending, error } = useEntityRecord<BrandRecord>("/brands", id);
  const back = () => router.push("/catalog/brands");

  if (isPending) return <LoadingState />;
  if (error || !data) {
    return <EmptyState title="Brand tidak ditemukan" description="Data gagal dimuat." />;
  }

  return (
    <FormPageProvider>
      <BrandFormDialog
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
