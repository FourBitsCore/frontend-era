import type { Metadata } from "next";
import OrdersClient from "./orders-client";

export const metadata: Metadata = {
  title: "Sales Order · Deral ERP",
};

export default function OrdersPage() {
  return <OrdersClient />;
}
