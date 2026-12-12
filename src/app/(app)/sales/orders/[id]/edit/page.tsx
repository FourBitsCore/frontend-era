"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import { LoadingState, EmptyState } from "@/components/loading-state";
import { useEntityRecord } from "@/hooks/use-entity-record";
import OrderFormDialog, { type OrderValues } from "../../order-form";

type OrderRaw = {
  id: string;
  customer: { id: string } | null;
  branch: { id: string } | null;
  quotation: { id: string } | null;
  orderDate: string;
  notes: string | null;
};

export default function EditOrderPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { data, isPending, error } = useEntityRecord<OrderRaw>("/sales-orders", id);
  const back = () => router.push("/sales/orders");

  if (isPending) return <LoadingState />;
  if (error || !data) {
    return <EmptyState title="Sales order tidak ditemukan" description="Data gagal dimuat." />;
  }

  const target: OrderValues = {
    id: data.id,
    customerId: data.customer?.id ?? "",
    branchId: data.branch?.id ?? "",
    quotationId: data.quotation?.id ?? null,
    orderDate: data.orderDate,
    notes: data.notes,
  };

  return (
    <FormPageProvider>
      <OrderFormDialog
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
