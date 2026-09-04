import type { Metadata } from "next";
import PriceListsClient from "./price-lists-client";

export const metadata: Metadata = {
  title: "Daftar Harga · Deral ERP",
};

export default function PriceListsPage() {
  return <PriceListsClient />;
}
