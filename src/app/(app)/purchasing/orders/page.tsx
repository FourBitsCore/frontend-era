import type { Metadata } from "next";
import OrdersClient from "./orders-client";

export const metadata: Metadata = {
  title: "Purchase Order · Deral ERP",
};

export default function PurchaseOrdersPage() {
  return <OrdersClient />;
}
