"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import { LoadingState, EmptyState } from "@/components/loading-state";
import { useEntityRecord } from "@/hooks/use-entity-record";
import ProductFormDialog, { type ProductValues } from "../../product-form";

export default function EditProductPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { data, isPending, error } = useEntityRecord<ProductValues>("/products", id);
  const back = () => router.push("/catalog/products");

  if (isPending) return <LoadingState />;
  if (error || !data) {
    return <EmptyState title="Produk tidak ditemukan" description="Data gagal dimuat." />;
  }

  return (
    <FormPageProvider>
      <ProductFormDialog
        open
        onOpenChange={(open) => {
          if (!open) back();
        }}
        target={data}
        onSaved={() => {}}
      />
    </FormPageProvider>
  );
}
