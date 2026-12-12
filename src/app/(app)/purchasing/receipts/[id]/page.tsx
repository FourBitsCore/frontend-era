"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import ReceiptDetail from "../receipt-detail";

export default function GoodsReceiptDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  return (
    <FormPageProvider>
      <ReceiptDetail
        open
        onOpenChange={(open) => {
          if (!open) router.push("/purchasing/receipts");
        }}
        id={id}
      />
    </FormPageProvider>
  );
}
