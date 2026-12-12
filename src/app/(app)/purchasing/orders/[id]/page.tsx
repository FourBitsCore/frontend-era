"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import OrderDetail from "../order-detail";

export default function PurchaseOrderDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  return (
    <FormPageProvider>
      <OrderDetail
        open
        onOpenChange={(open) => {
          if (!open) router.push("/purchasing/orders");
        }}
        id={id}
      />
    </FormPageProvider>
  );
}
