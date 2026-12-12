"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import { LoadingState, EmptyState } from "@/components/loading-state";
import { useEntityRecord } from "@/hooks/use-entity-record";
import QuotationFormDialog, { type QuotationValues } from "../../quotation-form";

type QuotationRaw = {
  id: string;
  customer: { id: string } | null;
  branch: { id: string } | null;
  quotationDate: string;
  validUntil: string | null;
  notes: string | null;
};

export default function EditQuotationPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { data, isPending, error } = useEntityRecord<QuotationRaw>("/quotations", id);
  const back = () => router.push("/sales/quotations");

  if (isPending) return <LoadingState />;
  if (error || !data) {
    return <EmptyState title="Quotation tidak ditemukan" description="Data gagal dimuat." />;
  }

  const target: QuotationValues = {
    id: data.id,
    customerId: data.customer?.id ?? "",
    branchId: data.branch?.id ?? "",
    quotationDate: data.quotationDate,
    validUntil: data.validUntil,
    notes: data.notes,
  };

  return (
    <FormPageProvider>
      <QuotationFormDialog
        open
        onOpenChange={(open) => {
          if (!open) back();
        }}
        target={target}
        onSaved={() => {}}
      />
    </FormPageProvider>
  );
}
