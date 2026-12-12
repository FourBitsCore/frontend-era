"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import InvoiceDetail from "../invoice-detail";

export default function InvoiceDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  return (
    <FormPageProvider>
      <InvoiceDetail id={id} onClose={() => router.push("/sales/invoices")} />
    </FormPageProvider>
  );
}
