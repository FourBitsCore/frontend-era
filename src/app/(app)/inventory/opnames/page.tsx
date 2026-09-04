import type { Metadata } from "next";
import OpnamesClient from "./opnames-client";

export const metadata: Metadata = {
  title: "Opname Stok · Deral ERP",
};

export default function OpnamesPage() {
  return <OpnamesClient />;
}