"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import DeliveryDetail from "../delivery-detail";

export default function DeliveryDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  return (
    <FormPageProvider>
      <DeliveryDetail id={id} onClose={() => router.push("/sales/deliveries")} />
    </FormPageProvider>
  );
}
