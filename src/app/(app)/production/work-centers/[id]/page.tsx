"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import WorkCenterDetailDialog from "../wc-detail";

export default function WorkCenterDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  return (
    <FormPageProvider>
      <WorkCenterDetailDialog id={id} onClose={() => router.push("/production/work-centers")} />
    </FormPageProvider>
  );
}
