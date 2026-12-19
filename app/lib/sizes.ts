// Server only: imports the full stock snapshot. Client components import from ./stock.
import stock from "../../Pegasus Size and Stock Snapshot, 8 December 2026.json";
import { publicLevel, type SizeStock, type StockLevel } from "./stock";

export { applyStock, fmtSize, type SizeStock, type StockLevel, type StockStatus } from "./stock";

export const sizes: SizeStock[] = (stock as SizeStock[])
  .slice()
  .sort((a, b) => a.display_order - b.display_order);

// Stock as bundled at build time, trimmed like live stock. Used when the live source fails.
export const bundledStock: StockLevel[] = sizes.map(publicLevel);

export const product = {
  name: sizes[0].product_name,
  colorway: sizes[0].colorway,
  styleCode: sizes[0].style_code,
  price: sizes[0].price,
};
