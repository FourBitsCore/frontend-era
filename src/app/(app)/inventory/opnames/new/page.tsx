"use client";

import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { scopedKey } from "@/lib/query-keys";
import { FormPageProvider } from "@/components/form-dialog";
import OpnameFormDialog from "../opname-form";

export default function NewStockOpnamePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const back = () => router.push("/inventory/opnames");

  return (
    <FormPageProvider>
      <OpnameFormDialog
        open
        onOpenChange={(open) => {
          if (!open) back();
        }}
        onSaved={() => {
          queryClient.invalidateQueries({ queryKey: scopedKey(["/stock-opnames"]) });
        }}
      />
    </FormPageProvider>
  );
}
