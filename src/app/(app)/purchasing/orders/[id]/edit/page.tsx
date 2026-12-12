"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import { LoadingState, EmptyState } from "@/components/loading-state";
import { useEntityRecord } from "@/hooks/use-entity-record";
import OrderFormDialog from "../../order-form";

type OrderRecord = {
  id: string;
  orderNumber: string;
};

export default function EditPurchaseOrderPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { data, isPending, error } = useEntityRecord<OrderRecord>(
    "/purchase-orders",
    id,
  );
  const back = () => router.push("/purchasing/orders");

  if (isPending) return <LoadingState />;
  if (error || !data) {
    return (
      <EmptyState
        title="Purchase order tidak ditemukan"
        description="Data gagal dimuat."
      />
    );
  }

  return (
    <FormPageProvider>
      <OrderFormDialog
        open
        onOpenChange={(open) => {
          if (!open) back();
        }}
        target={{ id: data.id, orderNumber: data.orderNumber }}
        onSaved={() => {}}
      />
    </FormPageProvider>
  );
}
