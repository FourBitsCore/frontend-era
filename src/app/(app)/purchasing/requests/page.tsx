import type { Metadata } from "next";
import RequestsClient from "./requests-client";

export const metadata: Metadata = {
  title: "Purchase Request · Deral ERP",
};

export default function PurchaseRequestsPage() {
  return <RequestsClient />;
}
