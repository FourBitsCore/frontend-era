"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import OrderDetail from "../order-detail";

export default function OrderDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  return (
    <FormPageProvider>
      <OrderDetail id={id} onClose={() => router.push("/sales/orders")} />
    </FormPageProvider>
  );
}
