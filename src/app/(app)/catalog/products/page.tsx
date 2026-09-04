import type { Metadata } from "next";
import ProductsClient from "./products-client";

export const metadata: Metadata = {
  title: "Produk · Deral ERP",
};

export default function ProductsPage() {
  return <ProductsClient />;
}
