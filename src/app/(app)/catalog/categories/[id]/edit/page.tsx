"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { FormPageProvider } from "@/components/form-dialog";
import { LoadingState, EmptyState } from "@/components/loading-state";
import { useEntityRecord } from "@/hooks/use-entity-record";
import CategoryFormDialog, { type CategoryFormValues } from "../../category-form";

type Category = {
  id: string;
  code: string;
  name: string;
  parentId: string | null;
};

export default function EditCategoryPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { data, isPending, error } = useEntityRecord<CategoryFormValues>(
    "/product-categories",
    id,
    { getById: false },
  );

  const { data: rawCategories } = useQuery<{ data: Category[] } | Category[] | { items: Category[] }>({
    queryKey: scopedKey(["/product-categories"]),
    queryFn: () => api.get("/product-categories?limit=100"),
  });

  const categories: Category[] = Array.isArray(rawCategories)
    ? rawCategories
    : (rawCategories as { data?: Category[] })?.data ?? [];

  const back = () => router.push("/catalog/categories");

  if (isPending) return <LoadingState />;
  if (error || !data) {
    return <EmptyState title="Kategori tidak ditemukan" description="Data gagal dimuat." />;
  }

  return (
    <FormPageProvider>
      <CategoryFormDialog
        open
        onOpenChange={(open) => {
          if (!open) back();
        }}
        target={data}
        categories={categories}
        onSaved={() => {}}
      />
    </FormPageProvider>
  );
}
