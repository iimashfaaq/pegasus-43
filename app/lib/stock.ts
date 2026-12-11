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

export const fmtSize = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
