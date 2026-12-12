"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import ProductDetailDialog from "../product-detail";

export default function ProductDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  return (
    <FormPageProvider>
      <ProductDetailDialog id={id} onClose={() => router.push("/catalog/products")} />
    </FormPageProvider>
  );
}
