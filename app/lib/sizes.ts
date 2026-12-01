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

export const product = {
  name: sizes[0].product_name,
  colorway: sizes[0].colorway,
  styleCode: sizes[0].style_code,
  price: sizes[0].price,
};

export const fmtSize = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
