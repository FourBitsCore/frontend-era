"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import OpnameDetailDialog from "../opname-detail";

export default function StockOpnameDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  return (
    <FormPageProvider>
      <OpnameDetailDialog id={id} onClose={() => router.push("/inventory/opnames")} />
    </FormPageProvider>
  );
}
