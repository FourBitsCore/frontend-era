import type { Metadata } from "next";
import BrandsClient from "./brands-client";

export const metadata: Metadata = {
  title: "Brand · Deral ERP",
};

export default function BrandsPage() {
  return <BrandsClient />;
}
