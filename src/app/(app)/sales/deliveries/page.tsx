import type { Metadata } from "next";
import DeliveriesClient from "./deliveries-client";

export const metadata: Metadata = {
  title: "Pengiriman · Deral ERP",
};

export default function DeliveriesPage() {
  return <DeliveriesClient />;
}