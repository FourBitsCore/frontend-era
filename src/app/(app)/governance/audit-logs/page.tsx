import type { Metadata } from "next";
import AuditLogsClient from "./audit-client";

export const metadata: Metadata = {
  title: "Audit Log · Deral ERP",
};

export default function AuditLogsPage() {
  return <AuditLogsClient />;
}