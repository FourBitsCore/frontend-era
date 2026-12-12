"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import TransferDetailDialog from "../transfer-detail";

export default function StockTransferDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  return (
    <FormPageProvider>
      <TransferDetailDialog id={id} onClose={() => router.push("/inventory/transfers")} />
    </FormPageProvider>
  );
}
