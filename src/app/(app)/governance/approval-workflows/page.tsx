import type { Metadata } from "next";
import ApprovalWorkflowsClient from "./approval-workflows-client";

export const metadata: Metadata = {
  title: "Workflow Persetujuan · Deral ERP",
};

export default function ApprovalWorkflowsPage() {
  return <ApprovalWorkflowsClient />;
}
