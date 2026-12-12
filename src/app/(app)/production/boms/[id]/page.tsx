"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import BomDetailDialog from "../bom-detail";

export default function BomDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  return (
    <FormPageProvider>
      <BomDetailDialog id={id} onClose={() => router.push("/production/boms")} />
    </FormPageProvider>
  );
}
