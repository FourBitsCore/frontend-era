#!/usr/bin/env node
/**
 * Seed a brand-new demo company end-to-end through the running ERP API.
 *
 * Usage:
 *   node scripts/seed-demo-company.mjs
 *   API_BASE_URL=http://localhost:3000/api/v1 ADMIN_USERNAME=admin ADMIN_PASSWORD=... node scripts/seed-demo-company.mjs
 *
 * Creates: company, branches, warehouses, users, COA, accounting settings,
 * fiscal period, taxes, categories, brands, customers, suppliers, products,
 * price lists, procurement (PR -> PO -> GR -> PI -> payment), stock transfer,
 * adjustment, stock opname, BOM + production order, sales quotation -> SO ->
 * delivery -> invoice -> payment, expense, manual journal, approval workflow
 * + approval request.
 */

import { randomUUID } from "node:crypto";

const API = process.env.API_BASE_URL ?? "http://localhost:3000/api/v1";
const ADMIN_USERNAME = process.env.ADMIN_USERNAME ?? "admin";
const ADMIN_PASSWORD = process.env.ADMIN_INITIAL_PASSWORD ?? process.env.ADMIN_PASSWORD ?? "ChangeMe123!";

const COMPANY_CODE = process.env.DEMO_COMPANY_CODE ?? "NDM";
const COMPANY_NAME = process.env.DEMO_COMPANY_NAME ?? "PT Nusantara Digital Mandiri";
const USER_PASSWORD = "Password123!";

const YEAR = new Date().getUTCFullYear();
const D = (day, month = 12) =>
  `${YEAR}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

let token = null;
let companyId = null;

function log(step, msg = "") {
  console.log(`\n▸ ${step}${msg ? ` — ${msg}` : ""}`);
}

async function call(method, path, body, opts = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (companyId && !opts.skipCompany) headers["X-Company-Id"] = companyId;
  if (opts.idempotent) headers["Idempotency-Key"] = randomUUID();

  const res = await fetch(`${API}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json;
  try {
    json = await res.json();
  } catch {
    throw new Error(`${method} ${path} -> ${res.status} non-JSON response`);
  }
  if (!res.ok || json.success === false) {
    const err = json?.error;
    throw new Error(
      `${method} ${path} -> ${res.status} ${err?.code ?? ""} ${err?.message ?? ""}`.trim(),
    );
  }
  return json.data;
}

const rowsOf = (value) => (Array.isArray(value) ? value : (value?.data ?? []));

async function createOrFind(path, listPath, body, key, value) {
  try {
    return await call("POST", path, body);
  } catch (error) {
    if (!/DUPLICATE|CONFLICT|OVERLAP|already exists|overlaps/i.test(error.message)) throw error;
    const list = rowsOf(await call("GET", `${listPath}?limit=100`));
    const found = list.find((row) => row[key] === value);
    if (!found) throw error;
    return found;
  }
}

async function login() {
  log("Login", ADMIN_USERNAME);
  const data = await call("POST", "/auth/login", {
    username: ADMIN_USERNAME,
    password: ADMIN_PASSWORD,
  });
  token = data.accessToken;
}

async function createCompany() {
  log("Create company", `${COMPANY_CODE} · ${COMPANY_NAME}`);
  let company;
  try {
    company = await call(
      "POST",
      "/companies",
      {
        code: COMPANY_CODE,
        name: COMPANY_NAME,
        legalName: COMPANY_NAME,
        taxNumber: "02.345.678.9-012.000",
        email: "hello@nusantara-digital.co.id",
        phone: "(021) 555-7700",
        address: "Jl. Gatot Subroto Kav. 21, Jakarta Selatan 12930",
        currencyCode: "IDR",
      },
      { skipCompany: true },
    );
  } catch (error) {
    if (!/DUPLICATE|CONFLICT|OVERLAP|already exists|overlaps/i.test(error.message)) throw error;
    const existing = await call("GET", "/companies", undefined, { skipCompany: true });
    company = existing.find((c) => c.code === COMPANY_CODE);
    if (!company) throw error;
  }
  companyId = company.id;
  console.log(`  companyId=${companyId}`);
}

async function createGovernance() {
  log("Branches & warehouses");
  const hq = await createOrFind(
    "/branches",
    "/branches",
    { code: "HQ", name: "Kantor Pusat Jakarta", email: "hq@nusantara-digital.co.id", phone: "(021) 555-7700", address: "Jl. Gatot Subroto Kav. 21, Jakarta Selatan" },
    "code",
    "HQ",
  );
  const sby = await createOrFind(
    "/branches",
    "/branches",
    { code: "SBY", name: "Cabang Surabaya", email: "sby@nusantara-digital.co.id", phone: "(031) 555-7701", address: "Jl. Raya Darmo No. 88, Surabaya" },
    "code",
    "SBY",
  );
  const whMain = await createOrFind(
    "/warehouses",
    "/warehouses",
    { code: "WH-HQ", name: "Gudang Utama Jakarta", branchId: hq.id, address: "Gudang A, Jl. Gatot Subroto Kav. 21" },
    "code",
    "WH-HQ",
  );
  const whSby = await createOrFind(
    "/warehouses",
    "/warehouses",
    { code: "WH-SBY", name: "Gudang Surabaya", branchId: sby.id, address: "Gudang B, Jl. Raya Darmo No. 88" },
    "code",
    "WH-SBY",
  );

  log("Demo users");
  const users = [
    { username: "manager.ndm", email: "manager@nusantara-digital.co.id", fullName: "Rina Manager", roleCode: "MANAGER" },
    { username: "sales.ndm", email: "sales@nusantara-digital.co.id", fullName: "Budi Sales", roleCode: "SALES" },
    { username: "purchasing.ndm", email: "purchasing@nusantara-digital.co.id", fullName: "Ani Purchasing", roleCode: "PURCHASING" },
    { username: "warehouse.ndm", email: "warehouse@nusantara-digital.co.id", fullName: "Dedi Warehouse", roleCode: "WAREHOUSE" },
    { username: "accounting.ndm", email: "accounting@nusantara-digital.co.id", fullName: "Sari Accounting", roleCode: "ACCOUNTING" },
    { username: "production.ndm", email: "production@nusantara-digital.co.id", fullName: "Rudi Produksi", roleCode: "PRODUCTION" },
  ];
  for (const u of users) {
    await createOrFind(
      "/users",
      "/users",
      {
        username: u.username,
        email: u.email,
        password: USER_PASSWORD,
        fullName: u.fullName,
        companyIds: [companyId],
        roles: [{ roleCode: u.roleCode, companyId }],
      },
      "username",
      u.username,
    );
  }

  return { hq, sby, whMain, whSby };
}

const COA = [
  ["1-0000", "Aset", "asset", true],
  ["1-1100", "Kas", "asset", false],
  ["1-1200", "Bank BCA", "asset", false],
  ["1-1300", "Piutang Usaha", "asset", false],
  ["1-1400", "Persediaan Barang", "asset", false],
  ["2-0000", "Liabilitas", "liability", true],
  ["2-2100", "Hutang Usaha", "liability", false],
  ["2-2200", "Hutang Pajak (PPN)", "liability", false],
  ["2-2300", "GR/IR Clearing", "liability", false],
  ["3-0000", "Ekuitas", "equity", true],
  ["3-3100", "Modal Disetor", "equity", false],
  ["4-0000", "Pendapatan", "revenue", true],
  ["4-4000", "Pendapatan Penjualan", "revenue", false],
  ["4-4100", "Pendapatan Jasa", "revenue", false],
  ["5-0000", "Harga Pokok Penjualan", "cost_of_goods_sold", true],
  ["5-5000", "HPP - Barang", "cost_of_goods_sold", false],
  ["6-0000", "Beban", "expense", true],
  ["6-6100", "Beban Gaji & Tunjangan", "expense", false],
  ["6-6200", "Beban Sewa", "expense", false],
  ["6-6300", "Beban Listrik & Air", "expense", false],
  ["6-6500", "Beban ATK & Operasional", "expense", false],
];

async function createAccounting() {
  log("Chart of accounts");
  const accounts = {};
  for (const [accountCode, accountName, accountType, isHeader] of COA) {
    const account = await createOrFind(
      "/chart-of-accounts",
      "/chart-of-accounts",
      { accountCode, accountName, accountType, isHeader },
      "accountCode",
      accountCode,
    );
    accounts[accountCode] = account.id;
  }

  log("Accounting settings");
  await call("PUT", "/accounting-settings", {
    arAccountId: accounts["1-1300"],
    apAccountId: accounts["2-2100"],
    revenueAccountId: accounts["4-4000"],
    taxAccountId: accounts["2-2200"],
    cogsAccountId: accounts["5-5000"],
    inventoryAccountId: accounts["1-1400"],
    cashAccountId: accounts["1-1100"],
    grIrAccountId: accounts["2-2300"],
  });

  log("Fiscal period");
  await createOrFind(
    "/fiscal-periods",
    "/fiscal-periods",
    { name: String(YEAR), startDate: `${YEAR}-01-01`, endDate: `${YEAR}-12-31` },
    "name",
    String(YEAR),
  );

  log("Cash accounts");
  await createOrFind(
    "/cash-accounts",
    "/cash-accounts",
    { accountId: accounts["1-1100"], code: "CASH-HQ", name: "Kas Kantor Pusat", accountType: "cash" },
    "code",
    "CASH-HQ",
  );
  await createOrFind(
    "/cash-accounts",
    "/cash-accounts",
    { accountId: accounts["1-1200"], code: "BCA-OPS", name: "Bank BCA Operasional", accountType: "bank" },
    "code",
    "BCA-OPS",
  );

  return accounts;
}

async function createCatalog() {
  log("Taxes");
  const tax = await createOrFind("/taxes", "/taxes", { code: "PPN11", name: "PPN 11%", rate: "11", isInclusive: false }, "code", "PPN11");

  log("Product categories");
  const catElec = await createOrFind("/product-categories", "/product-categories", { code: "RETAIL", name: "Produk Retail" }, "code", "RETAIL");
  const catApp = await createOrFind("/product-categories", "/product-categories", { code: "APPAREL", name: "Apparel & Konveksi" }, "code", "APPAREL");
  const catRaw = await createOrFind("/product-categories", "/product-categories", { code: "RAW", name: "Bahan Baku" }, "code", "RAW");
  const catSvc = await createOrFind("/product-categories", "/product-categories", { code: "SERVICE", name: "Jasa" }, "code", "SERVICE");

  log("Brands");
  const brandNdm = await createOrFind("/brands", "/brands", { name: "Nusantara" }, "name", "Nusantara");
  const brandLocal = await createOrFind("/brands", "/brands", { name: "Lokal Prima" }, "name", "Lokal Prima");

  log("Units");
  const units = rowsOf(await call("GET", "/units?limit=100"));
  const unitId = (code) => {
    const unit = units.find((u) => u.code === code);
    if (!unit) throw new Error(`Unit ${code} not found`);
    return unit.id;
  };

  log("Products & variants");
  const productDefs = [
    {
      code: "RM-COTTON", name: "Katun Combed 30s", productType: "raw_material",
      categoryId: catRaw.id, brandId: brandLocal.id, baseUnitId: unitId("KG"),
      variants: [{ sku: "RM-COT-30", variantName: "Katun Combed 30s", costPrice: "65000", sellingPrice: "80000", weightGram: "1000" }],
    },
    {
      code: "RM-THREAD", name: "Benang Jahit Polyester", productType: "raw_material",
      categoryId: catRaw.id, brandId: brandLocal.id, baseUnitId: unitId("ROLL"),
      variants: [{ sku: "RM-BNJ-POL", variantName: "Benang Polyester Roll", costPrice: "22000", sellingPrice: "30000" }],
    },
    {
      code: "RM-BUTTON", name: "Kancing Baju 18L", productType: "raw_material",
      categoryId: catRaw.id, brandId: brandLocal.id, baseUnitId: unitId("PCS"),
      variants: [{ sku: "RM-KNC-18L", variantName: "Kancing 18L", costPrice: "450", sellingPrice: "800" }],
    },
    {
      code: "FG-TSHIRT", name: "Kaos Polos Premium", productType: "variable",
      categoryId: catApp.id, brandId: brandNdm.id, baseUnitId: unitId("PCS"),
      variants: [
        { sku: "FG-TS-PRM-S", variantName: "Kaos Premium Size S", costPrice: "55000", sellingPrice: "99000" },
        { sku: "FG-TS-PRM-M", variantName: "Kaos Premium Size M", costPrice: "57000", sellingPrice: "105000" },
        { sku: "FG-TS-PRM-L", variantName: "Kaos Premium Size L", costPrice: "59000", sellingPrice: "110000" },
      ],
    },
    {
      code: "RT-BOTTLE", name: "Botol Minum Stainless", productType: "simple",
      categoryId: catElec.id, brandId: brandNdm.id, baseUnitId: unitId("PCS"),
      variants: [{ sku: "RT-BTL-500", variantName: "Botol 500ml", costPrice: "45000", sellingPrice: "85000", barcode: "8991000000011" }],
    },
    {
      code: "RT-TUMBLER", name: "Tumbler Custom", productType: "simple",
      categoryId: catElec.id, brandId: brandNdm.id, baseUnitId: unitId("PCS"),
      variants: [{ sku: "RT-TMB-350", variantName: "Tumbler 350ml", costPrice: "60000", sellingPrice: "120000", barcode: "8991000000028" }],
    },
    {
      code: "SVC-DESIGN", name: "Jasa Desain Logo", productType: "service",
      categoryId: catSvc.id, brandId: brandNdm.id, baseUnitId: unitId("UNIT"),
      variants: [{ sku: "SVC-DSN-LOGO", variantName: "Paket Desain Logo", costPrice: "0", sellingPrice: "1500000" }],
    },
  ];

  const variantBySku = {};
  const productByCode = {};
  for (const def of productDefs) {
    const product = await createOrFind(
      "/products",
      "/products",
      {
        code: def.code,
        name: def.name,
        productType: def.productType,
        categoryId: def.categoryId,
        brandId: def.brandId,
        baseUnitId: def.baseUnitId,
        variants: def.variants.map((v) => ({ ...v })),
      },
      "code",
      def.code,
    );
    productByCode[def.code] = product;
    const variants = product.variants ?? [];
    for (const v of variants) variantBySku[v.sku] = v;
  }

  log("Customers");
  const customers = [];
  for (const c of [
    { code: "C-NDM-01", name: "PT Retail Sejahtera", email: "po@retailsejahtera.co.id", phone: "(021) 555-8101", address: "Jl. Kemang Raya No. 12, Jakarta Selatan", creditLimit: "300000000" },
    { code: "C-NDM-02", name: "CV Kopi Nusantara", email: "order@kopinusantara.id", phone: "(022) 555-8102", address: "Jl. Braga No. 45, Bandung", creditLimit: "150000000" },
    { code: "C-NDM-03", name: "Toko Online Kreatif", email: "admin@kreatifstore.id", phone: "(031) 555-8103", address: "Jl. Rungkut Industri No. 8, Surabaya", creditLimit: "100000000" },
  ]) {
    customers.push(await createOrFind("/customers", "/customers", c, "code", c.code));
  }

  log("Suppliers");
  const suppliers = [];
  for (const s of [
    { code: "S-NDM-01", name: "PT Tekstil Prima Jaya", email: "sales@tekstilprima.co.id", phone: "(021) 555-8201", address: "Jl. Cigondewah No. 88, Bandung" },
    { code: "S-NDM-02", name: "PT Packaging Nusantara", email: "order@packagingnusantara.co.id", phone: "(021) 555-8202", address: "Jl. Industri Raya Blok C, Tangerang" },
  ]) {
    suppliers.push(await createOrFind("/suppliers", "/suppliers", s, "code", s.code));
  }

  log("Price lists");
  const retail = await createOrFind("/price-lists", "/price-lists", { code: "PL-RETAIL", name: "Harga Retail", currencyCode: "IDR" }, "code", "PL-RETAIL");
  const wholesale = await createOrFind("/price-lists", "/price-lists", { code: "PL-WHOLESALE", name: "Harga Grosir", currencyCode: "IDR" }, "code", "PL-WHOLESALE");
  await call("PUT", `/price-lists/${retail.id}/items`, {
    items: [
      { variantId: variantBySku["RT-BTL-500"].id, price: "85000", minQuantity: "1" },
      { variantId: variantBySku["RT-TMB-350"].id, price: "120000", minQuantity: "1" },
      { variantId: variantBySku["FG-TS-PRM-M"].id, price: "105000", minQuantity: "1" },
    ],
  }).catch((e) => console.log("  (price list items skipped:", e.message, ")"));
  await call("PUT", `/price-lists/${wholesale.id}/items`, {
    items: [
      { variantId: variantBySku["RT-BTL-500"].id, price: "75000", minQuantity: "10" },
      { variantId: variantBySku["RT-TMB-350"].id, price: "105000", minQuantity: "10" },
    ],
  }).catch((e) => console.log("  (price list items skipped:", e.message, ")"));

  return { tax, customers, suppliers, variantBySku, unitId, catRaw };
}

async function procurement(ctx) {
  const { whMain } = ctx.governance;
  const { suppliers, variantBySku, tax } = ctx.catalog;

  log("Purchase request");
  const pr = await call("POST", "/purchase-requests", {
    branchId: ctx.governance.hq.id,
    requestDate: D(1),
    items: [
      { variantId: variantBySku["RM-COT-30"].id, quantity: "200", notes: "Stok bahan baku kaos" },
      { variantId: variantBySku["RM-BNJ-POL"].id, quantity: "40", notes: "Benang jahit" },
      { variantId: variantBySku["RM-KNC-18L"].id, quantity: "2000", notes: "Kancing" },
      { variantId: variantBySku["RT-BTL-500"].id, quantity: "60", notes: "Stok botol retail" },
      { variantId: variantBySku["RT-TMB-350"].id, quantity: "40", notes: "Stok tumbler" },
    ],
  });
  await call("POST", `/purchase-requests/${pr.id}/submit`);
  await call("POST", `/purchase-requests/${pr.id}/approve`);
  const po = await call("POST", `/purchase-requests/${pr.id}/convert`, { supplierId: suppliers[0].id });
  await call("POST", `/purchase-orders/${po.id}/submit`);
  await call("POST", `/purchase-orders/${po.id}/approve`);

  log("Goods receipt");
  const poDetail = await call("GET", `/purchase-orders/${po.id}`);
  const gr = await call("POST", "/goods-receipts", {
    purchaseOrderId: po.id,
    warehouseId: whMain.id,
    receiptDate: D(5),
    items: poDetail.items.map((item) => ({
      variantId: item.variantId,
      quantity: item.quantity,
      unitCost: item.unitPrice,
    })),
  });
  await call("POST", `/goods-receipts/${gr.id}/post`, undefined, { idempotent: true });

  log("Purchase invoice");
  const pi = await call("POST", "/purchase-invoices", {
    supplierId: suppliers[0].id,
    purchaseOrderId: po.id,
    supplierInvoiceNumber: "SUP-INV-NDM-0001",
    invoiceDate: D(6),
    dueDate: D(31),
  });
  const piPosted = await call("POST", `/purchase-invoices/${pi.id}/post`, undefined, { idempotent: true });

  log("Supplier payment");
  await call(
    "POST",
    "/supplier-payments",
    {
      supplierId: suppliers[0].id,
      invoiceId: pi.id,
      paymentDate: D(8),
      amount: piPosted.totalAmount,
      paymentMethod: "transfer",
      referenceNumber: "TRF-SUP-NDM-0001",
    },
    { idempotent: true },
  );

  void tax;
  return { pr, po, gr, pi };
}

async function inventoryOps(ctx) {
  const { whMain, whSby } = ctx.governance;
  const { variantBySku } = ctx.catalog;

  log("Stock adjustment");
  await call("POST", "/stock-transactions/adjustments", {
    warehouseId: whMain.id,
    variantId: variantBySku["RT-BTL-500"].id,
    quantity: "5",
    unitCost: "45000",
    notes: "Koreksi stok awal botol",
  });

  log("Stock transfer HQ -> SBY");
  const transfer = await call("POST", "/stock-transfers", {
    fromWarehouseId: whMain.id,
    toWarehouseId: whSby.id,
    transferDate: D(9),
    notes: "Distribusi stok ke cabang Surabaya",
    items: [
      { variantId: variantBySku["RT-BTL-500"].id, quantity: "10" },
      { variantId: variantBySku["RT-TMB-350"].id, quantity: "5" },
    ],
  });
  await call("POST", `/stock-transfers/${transfer.id}/approve`);
  await call("POST", `/stock-transfers/${transfer.id}/ship`);
  await call("POST", `/stock-transfers/${transfer.id}/complete`);

  log("Stock opname");
  const balances = rowsOf(await call("GET", "/stock-balances?limit=100")).filter(
    (b) => b.warehouseId === whMain.id || b.warehouse?.id === whMain.id,
  );
  const balanceFor = (sku) => {
    const variantId = variantBySku[sku].id;
    const row = balances.find((b) => b.variantId === variantId);
    return Number(row?.quantity ?? 0);
  };
  const bottleVariant = variantBySku["RT-BTL-500"].id;
  const tumblerVariant = variantBySku["RT-TMB-350"].id;
  const opname = await call("POST", "/stock-opnames", {
    warehouseId: whMain.id,
    opnameDate: D(10),
    items: [{ variantId: bottleVariant }, { variantId: tumblerVariant }],
  });
  await call("PUT", `/stock-opnames/${opname.id}/counts`, {
    items: [
      { variantId: bottleVariant, countedQuantity: String(Math.max(0, balanceFor("RT-BTL-500") - 2)) },
      { variantId: tumblerVariant, countedQuantity: String(balanceFor("RT-TMB-350")) },
    ],
  });
  await call("POST", `/stock-opnames/${opname.id}/approve`);

  return { transfer, opname };
}

async function production(ctx) {
  const { whMain } = ctx.governance;
  const { variantBySku } = ctx.catalog;

  log("Work centers");
  const wc = await createOrFind("/work-centers", "/work-centers", { code: "WC-SEW", name: "Lini Jahit A", hourlyCost: "75000" }, "code", "WC-SEW");
  await createOrFind("/work-centers", "/work-centers", { code: "WC-CUT", name: "Lini Potong", hourlyCost: "60000" }, "code", "WC-CUT");

  log("Bill of materials");
  let bom;
  try {
    bom = await call("POST", "/bill-of-materials", {
      finishedVariantId: variantBySku["FG-TS-PRM-M"].id,
      version: "1",
      outputQuantity: "1",
      items: [
        { materialVariantId: variantBySku["RM-COT-30"].id, quantity: "1.5", scrapPercent: "5" },
        { materialVariantId: variantBySku["RM-BNJ-POL"].id, quantity: "0.2", scrapPercent: "2" },
        { materialVariantId: variantBySku["RM-KNC-18L"].id, quantity: "4", scrapPercent: "0" },
      ],
    });
  } catch (error) {
    if (!/DUPLICATE|already exists/i.test(error.message)) throw error;
    const list = rowsOf(await call("GET", "/bill-of-materials?limit=100"));
    bom = list.find(
      (b) =>
        b.finishedVariant?.id === variantBySku["FG-TS-PRM-M"].id ||
        b.finishedVariantId === variantBySku["FG-TS-PRM-M"].id,
    );
    if (!bom) throw error;
  }

  log("Production order");
  const order = await call("POST", "/production-orders", {
    bomId: bom.id,
    warehouseId: whMain.id,
    quantity: "20",
    plannedDate: D(11),
  });
  await call("POST", `/production-orders/${order.id}/plan`);
  const detail = await call("GET", `/production-orders/${order.id}`);
  await call("POST", `/production-orders/${order.id}/consume`, {
    items: detail.materials.map((m) => ({
      materialVariantId: m.materialVariantId,
      usedQuantity: m.plannedQuantity,
    })),
  });
  await call("POST", `/production-orders/${order.id}/complete`);

  return { wc, bom, order };
}

async function salesFlow(ctx) {
  const { whMain } = ctx.governance;
  const { customers } = ctx.catalog;
  const { variantBySku, tax } = ctx.catalog;

  log("Quotation");
  const quotation = await call("POST", "/quotations", {
    customerId: customers[0].id,
    branchId: ctx.governance.hq.id,
    quotationDate: D(2),
    validUntil: D(31),
    notes: "Penawaran paket retail dan jasa desain",
    items: [
      { variantId: variantBySku["RT-BTL-500"].id, quantity: "5", unitPrice: "85000", taxId: tax.id, description: "Botol minum stainless 500ml" },
      { variantId: variantBySku["RT-TMB-350"].id, quantity: "3", unitPrice: "120000", taxId: tax.id, description: "Tumbler custom 350ml" },
      { variantId: variantBySku["SVC-DSN-LOGO"].id, quantity: "1", unitPrice: "1500000", taxId: tax.id, description: "Jasa desain logo" },
    ],
  });
  await call("POST", `/quotations/${quotation.id}/send`);
  await call("POST", `/quotations/${quotation.id}/accept`);

  const orders = rowsOf(await call("GET", "/sales-orders?limit=20&sort=orderNumber:desc"));
  const orderId = orders[0]?.id;
  if (!orderId) throw new Error("Sales order not found after quotation accept");
  await call("POST", `/sales-orders/${orderId}/confirm`);

  log("Delivery");
  const delivery = await call("POST", "/deliveries", {
    salesOrderId: orderId,
    warehouseId: whMain.id,
    deliveryDate: D(12),
    items: [
      { variantId: variantBySku["RT-BTL-500"].id, quantity: "5" },
      { variantId: variantBySku["RT-TMB-350"].id, quantity: "3" },
    ],
  });
  await call("POST", `/deliveries/${delivery.id}/pack`);
  await call("POST", `/deliveries/${delivery.id}/ship`);
  await call("POST", `/deliveries/${delivery.id}/complete`);

  log("Sales invoice & payment");
  const invoice = await call("POST", "/sales-invoices", {
    customerId: customers[0].id,
    salesOrderId: orderId,
    branchId: ctx.governance.hq.id,
    invoiceDate: D(12),
    dueDate: D(31),
  });
  const invoicePosted = await call("POST", `/sales-invoices/${invoice.id}/post`, undefined, { idempotent: true });
  await call(
    "POST",
    "/customer-payments",
    {
      customerId: customers[0].id,
      invoiceId: invoice.id,
      paymentDate: D(13),
      amount: invoicePosted.totalAmount,
      paymentMethod: "transfer",
      referenceNumber: "TRF-CUST-NDM-0001",
    },
    { idempotent: true },
  );

  return { quotation, orderId, delivery, invoice };
}

async function accountingOps(ctx) {
  const { accounts } = ctx.accounting;
  const { whMain } = ctx.governance;

  log("Expense");
  const expense = await call("POST", "/expenses", {
    accountId: accounts["6-6500"],
    branchId: ctx.governance.hq.id,
    expenseDate: D(7),
    description: "Pembelian ATK dan perlengkapan kantor",
    amount: "750000",
  });
  await call("POST", `/expenses/${expense.id}/post`, undefined, { idempotent: true });

  log("Manual journal");
  const journal = await call("POST", "/journal-entries", {
    journalDate: D(9),
    description: "Penerimaan jasa konsultasi desain",
    lines: [
      { accountId: accounts["1-1200"], debit: "2000000", description: "Masuk rekening BCA" },
      { accountId: accounts["4-4100"], credit: "2000000", description: "Pendapatan jasa konsultasi" },
    ],
  });
  await call("POST", `/journal-entries/${journal.id}/post`, undefined, { idempotent: true });

  void whMain;
  return { expense, journal };
}

async function approvals(ctx) {
  log("Approval workflow");
  const roles = await call("GET", "/roles");
  const manager = roles.find((r) => r.code === "MANAGER");
  if (!manager) throw new Error("MANAGER role not found");

  const workflow = await createOrFind(
    "/approval-workflows",
    "/approval-workflows",
    {
      documentType: "purchase_orders",
      name: "PO Manager Approval",
      steps: [{ roleId: manager.id, minimumApprovals: 1 }],
    },
    "name",
    "PO Manager Approval",
  );

  log("Approval request");
  const request = await call("POST", "/approval-requests", {
    documentType: "purchase_orders",
    documentId: ctx.purchase.po.id,
    workflowId: workflow.id,
  });
  const adminToken = token;
  const managerSession = await call("POST", "/auth/login", {
    username: "manager.ndm",
    password: USER_PASSWORD,
  });
  token = managerSession.accessToken;
  await call("POST", `/approval-requests/${request.id}/approve`, {
    notes: "Anggaran tersedia, disetujui.",
  });
  token = adminToken;

  return { workflow, request };
}

async function main() {
  console.log(`Seeding demo company via ${API}`);
  await login();
  await createCompany();

  const governance = await createGovernance();
  const accounts = await createAccounting();
  const catalog = await createCatalog();

  const ctx = { governance, accounting: { accounts }, catalog };
  const purchase = await procurement(ctx);
  ctx.purchase = purchase;

  ctx.inventory = await inventoryOps(ctx);
  ctx.production = await production(ctx);
  ctx.sales = await salesFlow(ctx);
  ctx.accountingOps = await accountingOps(ctx);
  ctx.approvals = await approvals(ctx);

  console.log("\n================ DEMO COMPANY READY ================");
  console.log(`Company     : ${COMPANY_NAME} (${COMPANY_CODE})`);
  console.log(`Company ID  : ${companyId}`);
  console.log(`Admin login : ${ADMIN_USERNAME} / ${ADMIN_PASSWORD}`);
  console.log(`Demo users  : manager.ndm, sales.ndm, purchasing.ndm,`);
  console.log(`              warehouse.ndm, accounting.ndm, production.ndm`);
  console.log(`Password    : ${USER_PASSWORD}`);
  console.log(`Purchase    : PR ${purchase.pr.requestNumber ?? purchase.pr.id} -> PO ${purchase.po.orderNumber}`);
  console.log(`              GR ${purchase.gr.receiptNumber ?? purchase.gr.id} -> PI ${purchase.pi.invoiceNumber}`);
  console.log(`Sales       : Quote ${ctx.sales.quotation.quotationNumber} -> SO -> delivery -> invoice posted + paid`);
  console.log(`Production  : MO ${ctx.production.order.orderNumber} completed`);
  console.log(`Inventory   : transfer ${ctx.inventory.transfer.transferNumber} completed, opname approved`);
  console.log(`Accounting  : expense + manual journal posted, fiscal ${YEAR} open`);
  console.log(`Approvals   : workflow "${ctx.approvals.workflow.name}" + request approved`);
  console.log("====================================================");
}

main().catch((error) => {
  console.error("\nSEED FAILED:", error.message);
  process.exit(1);
});
