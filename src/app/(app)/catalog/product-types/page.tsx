import type { Metadata } from "next";
import ProductTypesClient from "./product-types-client";

export const metadata: Metadata = {
  title: "Tipe Produk · Deral ERP",
};

export default function ProductTypesPage() {
  return <ProductTypesClient />;
}