import type { Metadata } from "next";
import WorkCentersClient from "./wc-client";

export const metadata: Metadata = {
  title: "Work Centers · Deral ERP",
};

export default function WorkCentersPage() {
  return <WorkCentersClient />;
}