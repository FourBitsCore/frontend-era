"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import RequestDetail from "../request-detail";

export default function PurchaseRequestDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  return (
    <FormPageProvider>
      <RequestDetail
        open
        onOpenChange={(open) => {
          if (!open) router.push("/purchasing/requests");
        }}
        id={id}
      />
    </FormPageProvider>
  );
}
