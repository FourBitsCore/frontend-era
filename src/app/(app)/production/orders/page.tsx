import type { Metadata } from "next";
import ProductionOrdersClient from "./po-client";

export const metadata: Metadata = {
  title: "Production Orders · Deral ERP",
};

export default function ProductionOrdersPage() {
  return <ProductionOrdersClient />;
}