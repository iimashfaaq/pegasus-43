// Types and helpers that client components may import. Keep this file free of
// the stock snapshot import, or the whole snapshot ends up in the browser bundle.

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
  // Only sent to the browser for low_stock sizes ("Only 3 left"). null otherwise.
  stock_quantity: number | null;
  stock_status: StockStatus;
  launch_date: string;
};

export type StockLevel = Pick<SizeStock, "sku" | "stock_status" | "stock_quantity">;

// What the browser may see: exact counts only where the page shows them.
export function publicLevel({ sku, stock_status, stock_quantity }: StockLevel): StockLevel {
  return { sku, stock_status, stock_quantity: stock_status === "low_stock" ? stock_quantity : null };
}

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
// to the last good stock instead of crashing the page. stock_quantity may be null,
// as publicLevel sends it for sizes that are not low stock.
export function parseStockLevels(data: unknown): StockLevel[] | null {
  if (!Array.isArray(data)) return null;
  const levels: StockLevel[] = [];
  for (const row of data) {
    if (typeof row !== "object" || row === null) return null;
    const { sku, stock_status, stock_quantity } = row as Record<string, unknown>;
    if (typeof sku !== "string") return null;
    if (!STATUSES.includes(stock_status as StockStatus)) return null;
    const qtyOk =
      stock_quantity === null ||
      (typeof stock_quantity === "number" && Number.isFinite(stock_quantity) && stock_quantity >= 0);
    if (!qtyOk) return null;
    levels.push({ sku, stock_status: stock_status as StockStatus, stock_quantity: stock_quantity as number | null });
  }
  return levels;
}

// Launch rule: each shopper can have at most this many pairs of one size in the bag.
export const PER_CUSTOMER_LIMIT = 2;

// Most pairs of this size one shopper may hold: the launch limit, or less if a
// low-stock size has fewer left. Never larger than PER_CUSTOMER_LIMIT, so the cap
// never reveals stock depth. Counts are only known for low-stock sizes (publicLevel).
export function bagCap({ stock_status, stock_quantity }: Pick<StockLevel, "stock_status" | "stock_quantity">): number {
  if (stock_status === "sold_out") return 0;
  if (stock_status === "low_stock" && stock_quantity !== null) return Math.min(PER_CUSTOMER_LIMIT, stock_quantity);
  return PER_CUSTOMER_LIMIT;
}

export const fmtSize = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
