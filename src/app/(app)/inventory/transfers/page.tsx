import type { Metadata } from "next";
import TransfersClient from "./transfers-client";

export const metadata: Metadata = {
  title: "Transfer Stok · Deral ERP",
};

export default function TransfersPage() {
  return <TransfersClient />;
}