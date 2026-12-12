"use client";

import { useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import ReceiptFormDialog from "../receipt-form";

export default function NewGoodsReceiptPage() {
  const router = useRouter();
  const back = () => router.push("/purchasing/receipts");

  return (
    <FormPageProvider>
      <ReceiptFormDialog
        open
        onOpenChange={(open) => {
          if (!open) back();
        }}
        onSaved={() => {}}
      />
    </FormPageProvider>
  );
}
