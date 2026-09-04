import type { Metadata } from "next";
import PaymentsClient from "./payments-client";

export const metadata: Metadata = {
  title: "Pembayaran Pelanggan · Deral ERP",
};

export default function PaymentsPage() {
  return <PaymentsClient />;
}