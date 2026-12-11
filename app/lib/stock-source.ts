// Server only. The one place that knows where live stock comes from.
// To use a real inventory service, replace the body of getStock() and keep its
// return type. The page and /api/stock need no other change.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { publicLevel, type SizeStock, type StockLevel } from "./stock";

// Returns only what the browser may see (see publicLevel).
// For now: the 8 December 2026 snapshot, read on every call so an edit to the
// file shows up without a rebuild.
export async function getStock(): Promise<StockLevel[]> {
  const file = join(process.cwd(), "Pegasus Size and Stock Snapshot, 8 December 2026.json");
  const rows = JSON.parse(await readFile(file, "utf8")) as SizeStock[];
  return rows.map(publicLevel);
}
