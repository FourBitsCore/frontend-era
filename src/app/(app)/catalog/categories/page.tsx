import type { Metadata } from "next";
import CategoriesClient from "./categories-client";

export const metadata: Metadata = {
  title: "Kategori Produk · Deral ERP",
};

export default function CategoriesPage() {
  return <CategoriesClient />;
}
