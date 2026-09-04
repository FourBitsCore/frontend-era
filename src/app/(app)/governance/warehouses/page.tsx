import type { Metadata } from "next";
import WarehousesClient from "./warehouses-client";

export const metadata: Metadata = {
  title: "Gudang · Deral ERP",
};

export default function WarehousesPage() {
  return <WarehousesClient />;
}