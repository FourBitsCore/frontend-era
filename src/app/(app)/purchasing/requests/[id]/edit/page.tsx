"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import { LoadingState, EmptyState } from "@/components/loading-state";
import { useEntityRecord } from "@/hooks/use-entity-record";
import RequestFormDialog from "../../request-form";

type RequestRecord = {
  id: string;
  branch?: { id: string } | null;
  requestDate: string;
};

export default function EditPurchaseRequestPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { data, isPending, error } = useEntityRecord<RequestRecord>(
    "/purchase-requests",
    id,
  );
  const back = () => router.push("/purchasing/requests");

  if (isPending) return <LoadingState />;
  if (error || !data) {
    return (
      <EmptyState
        title="Purchase request tidak ditemukan"
        description="Data gagal dimuat."
      />
    );
  }

  return (
    <FormPageProvider>
      <RequestFormDialog
        open
        onOpenChange={(open) => {
          if (!open) back();
        }}
        target={{
          id: data.id,
          branchId: data.branch?.id ?? "",
          requestDate: data.requestDate,
        }}
        onSaved={() => {}}
      />
    </FormPageProvider>
  );
}
