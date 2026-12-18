import stock from "../../Pegasus Size and Stock Snapshot, 8 December 2026.json";

export type StockStatus = "in_stock" | "low_stock" | "sold_out";

export type SizeStock = {
  sku: string;
  style_code: string;
  product_name: string;
  colorway: string;
  price: number;
  size_label: string;
  size_us_men: number;
  size_us_women: number;
  size_eu: string;
  display_order: number;
  in_stock: boolean;
  stock_quantity: number;
  stock_status: StockStatus;
  launch_date: string;
};

export type StockLevel = Pick<SizeStock, "sku" | "stock_status" | "stock_quantity">;

export const sizes: SizeStock[] = (stock as SizeStock[])
  .slice()
  .sort((a, b) => a.display_order - b.display_order);

// Updates stock fields by SKU. The list of sizes and their order never change,
// so a stock update cannot add, remove or move a button.
export function applyStock(list: SizeStock[], levels: StockLevel[]): SizeStock[] {
  const bySku = new Map(levels.map((l) => [l.sku, l]));
  return list.map((s) => {
    const level = bySku.get(s.sku);
    if (!level) return s;
    return { ...s, stock_status: level.stock_status, stock_quantity: level.stock_quantity };
  });
}

const STATUSES: readonly StockStatus[] = ["in_stock", "low_stock", "sold_out"];

// Checks untrusted stock data (a network reply or a file someone edited). Returns
// null unless it is an array of well-formed stock rows, so callers can fall back
// to the last good stock instead of crashing the page.
export function parseStockLevels(data: unknown): StockLevel[] | null {
  if (!Array.isArray(data)) return null;
  const levels: StockLevel[] = [];
  for (const row of data) {
    if (typeof row !== "object" || row === null) return null;
    const { sku, stock_status, stock_quantity } = row as Record<string, unknown>;
    if (typeof sku !== "string") return null;
    if (!STATUSES.includes(stock_status as StockStatus)) return null;
    if (typeof stock_quantity !== "number" || !Number.isFinite(stock_quantity) || stock_quantity < 0) return null;
    levels.push({ sku, stock_status: stock_status as StockStatus, stock_quantity });
  }
  return levels;
}

// Stock as bundled at build time. Used when the live source fails.
export const bundledStock: StockLevel[] = sizes.map(({ sku, stock_status, stock_quantity }) => ({
  sku,
  stock_status,
  stock_quantity,
}));

// Launch rule: each shopper can have at most this many pairs of one size in the bag.
export const PER_CUSTOMER_LIMIT = 2;

// Most pairs of this size one shopper may hold: the launch limit, or less if stock is lower.
// Deliberately never larger than PER_CUSTOMER_LIMIT, so the cap never reveals stock depth.
export const bagCap = (s: Pick<SizeStock, "stock_status" | "stock_quantity">) =>
  s.stock_status === "sold_out" ? 0 : Math.min(PER_CUSTOMER_LIMIT, s.stock_quantity);

export const product = {
  name: sizes[0].product_name,
  colorway: sizes[0].colorway,
  styleCode: sizes[0].style_code,
  price: sizes[0].price,
};

export const fmtSize = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
