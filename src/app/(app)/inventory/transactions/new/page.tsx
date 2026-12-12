"use client";

import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { scopedKey } from "@/lib/query-keys";
import { FormPageProvider } from "@/components/form-dialog";
import AdjustmentFormDialog from "../adjustment-form";

export default function NewStockAdjustmentPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const back = () => router.push("/inventory/transactions");

  return (
    <FormPageProvider>
      <AdjustmentFormDialog
        open
        onOpenChange={(open) => {
          if (!open) back();
        }}
        onSaved={() => {
          queryClient.invalidateQueries({ queryKey: scopedKey(["/stock-transactions"]) });
        }}
      />
    </FormPageProvider>
  );
}
