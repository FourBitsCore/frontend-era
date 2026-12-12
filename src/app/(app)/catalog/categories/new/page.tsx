"use client";

import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import { FormPageProvider } from "@/components/form-dialog";
import CategoryFormDialog from "../category-form";

type Category = {
  id: string;
  code: string;
  name: string;
  parentId: string | null;
};

export default function NewCategoryPage() {
  const router = useRouter();
  const back = () => router.push("/catalog/categories");

  const { data: rawCategories } = useQuery<{ data: Category[] } | Category[] | { items: Category[] }>({
    queryKey: scopedKey(["/product-categories"]),
    queryFn: () => api.get("/product-categories?limit=100"),
  });

  const categories: Category[] = Array.isArray(rawCategories)
    ? rawCategories
    : (rawCategories as { data?: Category[] })?.data ?? [];

  return (
    <FormPageProvider>
      <CategoryFormDialog
        open
        onOpenChange={(open) => {
          if (!open) back();
        }}
        target={null}
        categories={categories}
        onSaved={() => {}}
      />
    </FormPageProvider>
  );
}
