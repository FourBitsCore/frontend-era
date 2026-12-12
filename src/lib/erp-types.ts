export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ListQueryParams {
  page?: number;
  limit?: number;
  sort?: string;
  search?: string;
  status?: string;
}

export type DocumentStatus =
  | "draft"
  | "sent"
  | "accepted"
  | "rejected"
  | "cancelled"
  | "confirmed"
  | "processing"
  | "completed"
  | "posted"
  | "void"
  | "paid"
  | "partially_paid"
  | "submitted"
  | "approved"
  | "packed"
  | "shipped"
  | "counted"
  | "in_transit"
  | "received"
  | "partially_received"
  | "planned"
  | "in_progress"
  | "active"
  | "inactive";

export const STATUS_STYLES: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  sent: "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  accepted: "bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  rejected: "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300",
  cancelled: "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300",
  confirmed: "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  processing: "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
  completed: "bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  posted: "bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  void: "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300",
  paid: "bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  partially_paid: "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
  submitted: "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  approved: "bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  packed: "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  shipped: "bg-violet-50 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300",
  counted: "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  in_transit: "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
  received: "bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  partially_received: "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
  planned: "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  active: "bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  inactive: "bg-muted text-muted-foreground",
};

export const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  sent: "Terkirim",
  accepted: "Diterima",
  rejected: "Ditolak",
  cancelled: "Dibatalkan",
  confirmed: "Dikonfirmasi",
  processing: "Diproses",
  completed: "Selesai",
  posted: "Posted",
  void: "Void",
  paid: "Lunas",
  partially_paid: "Bayar Sebagian",
  submitted: "Disubmit",
  approved: "Disetujui",
  packed: "Dikemas",
  shipped: "Dikirim",
  counted: "Dihitung",
  in_transit: "Dalam Perjalanan",
  received: "Diterima",
  partially_received: "Diterima Sebagian",
  planned: "Direncanakan",
  active: "Aktif",
  inactive: "Non-aktif",
};

export const MODULE_GROUPS = [
  { label: "Umum", items: [{ label: "Dasbor", href: "/", icon: "House" }] },
  {
    label: "Katalog",
    items: [
      { label: "Produk", href: "/catalog/products", icon: "Cube" },
      { label: "Tipe Produk", href: "/catalog/product-types", icon: "Stack" },
      { label: "Kategori", href: "/catalog/categories", icon: "Tag" },
      { label: "Brand", href: "/catalog/brands", icon: "Star" },
      { label: "Unit", href: "/catalog/units", icon: "Scales" },
      { label: "Pajak", href: "/catalog/taxes", icon: "Money" },
      { label: "Daftar Harga", href: "/catalog/price-lists", icon: "ChartBar" },
      { label: "Pelanggan", href: "/catalog/customers", icon: "Storefront" },
      { label: "Pemasok", href: "/catalog/suppliers", icon: "Package" },
    ],
  },
  {
    label: "Penjualan",
    items: [
      { label: "Quotation", href: "/sales/quotations", icon: "ClipboardText" },
      { label: "Sales Order", href: "/sales/orders", icon: "ShoppingCart" },
      { label: "Pengiriman", href: "/sales/deliveries", icon: "Truck" },
      { label: "Invoice", href: "/sales/invoices", icon: "Bank" },
      { label: "Pembayaran", href: "/sales/payments", icon: "Wallet" },
    ],
  },
  {
    label: "Pembelian",
    items: [
      { label: "Request", href: "/purchasing/requests", icon: "ClipboardText" },
      { label: "PO", href: "/purchasing/orders", icon: "ShoppingCart" },
      { label: "Penerimaan", href: "/purchasing/receipts", icon: "Package" },
      { label: "Invoice", href: "/purchasing/invoices", icon: "Bank" },
      { label: "Pembayaran", href: "/purchasing/payments", icon: "Wallet" },
    ],
  },
  {
    label: "Inventori",
    items: [
      { label: "Stok", href: "/inventory/stock", icon: "Cube" },
      { label: "Transaksi", href: "/inventory/transactions", icon: "ArrowsLeftRight" },
      { label: "Transfer", href: "/inventory/transfers", icon: "ArrowsClockwise" },
      { label: "Opname", href: "/inventory/opnames", icon: "BookOpen" },
    ],
  },
  {
    label: "Akuntansi",
    items: [
      { label: "COA", href: "/accounting/chart-of-accounts", icon: "ListNumbers" },
      { label: "Periode Fiskal", href: "/accounting/fiscal-periods", icon: "Calendar" },
      { label: "Jurnal", href: "/accounting/journals", icon: "BookOpen" },
      { label: "Pengeluaran", href: "/accounting/expenses", icon: "Money" },
      { label: "Kas", href: "/accounting/cash-accounts", icon: "Wallet" },
      { label: "Pengaturan", href: "/accounting/settings", icon: "Gear" },
    ],
  },
  {
    label: "Produksi",
    items: [
      { label: "Work Center", href: "/production/work-centers", icon: "Factory" },
      { label: "BOM", href: "/production/boms", icon: "ListNumbers" },
      { label: "Production Order", href: "/production/orders", icon: "Gear" },
    ],
  },
  { label: "Laporan", items: [{ label: "Laporan", href: "/reports", icon: "ChartBar" }] },
  {
    label: "Tata Kelola",
    items: [
      { label: "Perusahaan", href: "/governance/companies", icon: "Buildings" },
      { label: "Cabang", href: "/governance/branches", icon: "MapPin" },
      { label: "Gudang", href: "/governance/warehouses", icon: "Package" },
      { label: "Pengguna", href: "/governance/users", icon: "Users" },
      { label: "Workflow Persetujuan", href: "/governance/approval-workflows", icon: "Gear" },
      { label: "Persetujuan", href: "/governance/approvals", icon: "Shield" },
      { label: "Audit", href: "/governance/audit-logs", icon: "FileText" },
    ],
  },
];