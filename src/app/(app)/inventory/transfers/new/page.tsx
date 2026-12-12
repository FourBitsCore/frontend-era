"use client";

import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { scopedKey } from "@/lib/query-keys";
import { FormPageProvider } from "@/components/form-dialog";
import TransferFormDialog from "../transfer-form";

export default function NewStockTransferPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const back = () => router.push("/inventory/transfers");

  return (
    <FormPageProvider>
      <TransferFormDialog
        open
        onOpenChange={(open) => {
          if (!open) back();
        }}
        onSaved={() => {
          queryClient.invalidateQueries({ queryKey: scopedKey(["/stock-transfers"]) });
        }}
      />
    </FormPageProvider>
  );
}
