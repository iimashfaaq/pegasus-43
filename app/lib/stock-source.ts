// Server only. The one place that knows where live stock comes from.
// To use a real inventory service, replace the body of readStock() and keep its
// return type. The page and /api/stock need no other change.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { bundledStock, parseStockLevels, type StockLevel } from "./sizes";

// For now: the 8 December 2026 snapshot, read on every call so an edit to the
// file shows up without a rebuild.
async function readStock(): Promise<StockLevel[]> {
  const file = join(process.cwd(), "Pegasus Size and Stock Snapshot, 8 December 2026.json");
  const levels = parseStockLevels(JSON.parse(await readFile(file, "utf8")));
  if (!levels) throw new Error("stock snapshot is not a list of stock rows");
  return levels;
}

// Never throws. If the live source is missing or broken, the page still renders
// with the stock bundled at build time instead of returning a 500.
export async function getStock(): Promise<StockLevel[]> {
  try {
    return await readStock();
  } catch (err) {
    console.error("getStock: live stock unavailable, using bundled stock", err);
    return bundledStock;
  }
}
