"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import QuotationDetail from "../quotation-detail";

export default function QuotationDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  return (
    <FormPageProvider>
      <QuotationDetail id={id} onClose={() => router.push("/sales/quotations")} />
    </FormPageProvider>
  );
}
