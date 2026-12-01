// Fails if speed-budget.json is malformed or a watched data-testid is missing from the served page.
import { readFileSync } from "node:fs";

const url = process.argv[2] ?? "http://localhost:3000/";
const watched = ["size-grid", "size-button", "size-button-sold-out", "main-photo", "price"];
const keys = ["performance_score_min", "size_grid_shift_px_max", "size_button_min_px", "size_grid_top_px"];
const failures = [];

const budget = JSON.parse(readFileSync("speed-budget.json", "utf8"));
if (JSON.stringify(Object.keys(budget).sort()) !== JSON.stringify([...keys].sort()))
  failures.push(`speed-budget.json keys must be exactly: ${keys.join(", ")}`);
if (!(budget.performance_score_min >= 90 && budget.performance_score_min <= 100)) failures.push("performance_score_min must be 90-100");
if (budget.size_grid_shift_px_max !== 0) failures.push("size_grid_shift_px_max must be 0");
if (!(budget.size_button_min_px >= 44)) failures.push("size_button_min_px must be >= 44");
// Top edge of the size grid on a 375x812 phone, in CSS px. A layout change must update it on purpose.
if (!Number.isInteger(budget.size_grid_top_px) || budget.size_grid_top_px <= 0) failures.push("size_grid_top_px must be a positive integer");

const html = await (await fetch(url)).text();
for (const id of watched)
  if (!html.includes(`data-testid="${id}"`)) failures.push(`missing [data-testid="${id}"]`);

if (failures.length) { console.error(failures.join("\n")); process.exit(1); }
console.log("budget file and all 5 watched data-testid elements OK");
