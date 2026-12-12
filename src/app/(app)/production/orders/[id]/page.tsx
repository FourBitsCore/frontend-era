"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import ProductionOrderDetailDialog from "../po-detail";

export default function ProductionOrderDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  return (
    <FormPageProvider>
      <ProductionOrderDetailDialog
        id={id}
        onClose={() => router.push("/production/orders")}
      />
    </FormPageProvider>
  );
}
