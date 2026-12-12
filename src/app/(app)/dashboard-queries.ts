"use client";

import { useQuery } from "@tanstack/react-query";
import { api, toQueryString } from "@/lib/api";
import { scopedKey } from "@/lib/query-keys";
import type { PaginatedResponse } from "@/lib/erp-types";

export type InvoiceRow = {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  status: string;
  totalAmount: string;
  paidAmount: string;
  customer?: { name: string } | null;
  supplier?: { name: string } | null;
};

export type ReceivableRow = {
  customerId: string;
  customerCode: string;
  customerName: string;
  outstanding: string;
};

export type PayableRow = {
  supplierId: string;
  supplierCode: string;
  supplierName: string;
  outstanding: string;
};

export type StockBalanceRow = {
  id: string;
  quantity: string;
  reservedQuantity: string;
  availableQuantity: string;
  variant: { sku: string; variantName: string; product: { name: string } };
};

function useScopedQuery<T>(key: string, path: string, enabled: boolean) {
  return useQuery({
    queryKey: scopedKey([key]),
    queryFn: () => api.get<T>(path),
    enabled,
    placeholderData: (previous) => previous,
  });
}

export function useDashboardQueries(enabled: boolean) {
  const receivables = useScopedQuery<ReceivableRow[]>(
    "reports/receivables",
    "/sales-reports/receivables",
    enabled,
  );
  const payables = useScopedQuery<PayableRow[]>(
    "reports/payables",
    "/purchase-reports/payables",
    enabled,
  );
  const stock = useQuery({
    queryKey: scopedKey(["stock-balances", "dashboard"]),
    queryFn: () =>
      api.get<PaginatedResponse<StockBalanceRow>>(
        `/stock-balances${toQueryString({ limit: 100, sort: "quantity:desc" })}`,
      ),
    enabled,
    placeholderData: (previous) => previous,
  });
  const recentInvoices = useQuery({
    queryKey: scopedKey(["sales-invoices", "dashboard"]),
    queryFn: () =>
      api.get<PaginatedResponse<InvoiceRow>>(
        `/sales-invoices${toQueryString({ limit: 5, sort: "createdAt:desc" })}`,
      ),
    enabled,
    placeholderData: (previous) => previous,
  });
  const trendInvoices = useQuery({
    queryKey: scopedKey(["sales-invoices", "trend"]),
    queryFn: () =>
      api.get<PaginatedResponse<InvoiceRow>>(
        `/sales-invoices${toQueryString({ limit: 100, sort: "invoiceDate:desc" })}`,
      ),
    enabled,
    placeholderData: (previous) => previous,
  });

  return { receivables, payables, stock, recentInvoices, trendInvoices };
}

export interface MonthBucket {
  key: string;
  label: string;
  total: number;
  count: number;
}

const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export function buildMonthlyTrend(rows: InvoiceRow[], months = 6): MonthBucket[] {
  const now = new Date();
  const buckets: MonthBucket[] = [];
  const index = new Map<string, number>();
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    index.set(key, buckets.length);
    buckets.push({ key, label: MONTH_SHORT[d.getMonth()], total: 0, count: 0 });
  }
  for (const row of rows) {
    if (row.status !== "posted" && row.status !== "partially_paid" && row.status !== "paid") continue;
    const d = new Date(row.invoiceDate);
    if (Number.isNaN(d.getTime())) continue;
    const slot = index.get(`${d.getFullYear()}-${d.getMonth()}`);
    if (slot === undefined) continue;
    buckets[slot].total += Number(row.totalAmount) || 0;
    buckets[slot].count += 1;
  }
  return buckets;
}
