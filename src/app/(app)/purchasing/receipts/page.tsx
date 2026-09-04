import type { Metadata } from "next";
import ReceiptsClient from "./receipts-client";

export const metadata: Metadata = {
  title: "Goods Receipt · Deral ERP",
};

export default function GoodsReceiptsPage() {
  return <ReceiptsClient />;
}
