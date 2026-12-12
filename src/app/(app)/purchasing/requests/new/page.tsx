"use client";

import { useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import RequestFormDialog from "../request-form";

export default function NewPurchaseRequestPage() {
  const router = useRouter();
  const back = () => router.push("/purchasing/requests");

  return (
    <FormPageProvider>
      <RequestFormDialog
        open
        onOpenChange={(open) => {
          if (!open) back();
        }}
        target={null}
        onSaved={() => {}}
      />
    </FormPageProvider>
  );
}
