"use client";

import { useParams, useRouter } from "next/navigation";
import { FormPageProvider } from "@/components/form-dialog";
import { LoadingState, EmptyState } from "@/components/loading-state";
import { useEntityRecord } from "@/hooks/use-entity-record";
import ProductTypeFormDialog from "../../product-type-form";

type ProductTypeRecord = {
  id: string;
  companyId: string | null;
  code: string;
  name: string;
  description: string | null;
  isStockable: boolean;
  isService: boolean;
  hasVariants: boolean;
  hasBom: boolean;
  status: string;
};

export default function EditProductTypePage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { data, isPending, error } = useEntityRecord<ProductTypeRecord>(
    "/product-types",
    id,
  );
  const back = () => router.push("/catalog/product-types");

  if (isPending) return <LoadingState />;
  if (error || !data) {
    return <EmptyState title="Tipe produk tidak ditemukan" description="Data gagal dimuat." />;
  }

  return (
    <FormPageProvider>
      <ProductTypeFormDialog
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
