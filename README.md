https://pegasus-43-psi.vercel.app/

# Pegasus 43 launch page

Phone-first product page for the Nike Pegasus 43 (Black/White-Volt, $140), built with Next.js.

## Live stock

- The size picker requests [`/api/stock`](app/api/stock/route.ts) once on load, then 15 seconds after each reply. It pauses while the tab is hidden and refreshes when the tab comes back.
- [`getStock()`](app/lib/stock-source.ts) is the only code that knows where stock comes from. For now it reads the 8 December snapshot. To use a real inventory service, replace its body and keep the return type: `sku`, `stock_status` and `stock_quantity` for each size.
- An update changes button states only. The list of sizes and their order stay fixed, so the grid does not move.
- If the selected size sells out, the selection clears, Add to Bag is disabled and the message line says the size just sold out.
- If a request fails, the page keeps the last stock it received and tries again.

## Mobile Lighthouse

The runs and screenshot below were made before live stock was added.

Run on 1 December 2026 against the live URL (not localhost), with Lighthouse 13.6.0 and [`lighthouse.config.cjs`](lighthouse.config.cjs): 375 × 812 at 3x, simulated Slow 4G, 4x CPU slowdown, performance category only.

| Run | Score | FCP | LCP | TBT | CLS | Report |
|---|---|---|---|---|---|---|
| 1 | 99 | 0.79 s | 1.63 s | 87 ms | 0 | [HTML](reports/live-2026-12-01-run1.report.html) · [JSON](reports/live-2026-12-01-run1.report.json) |
| 2 | 99 | 0.78 s | 1.61 s | 86 ms | 0 | [HTML](reports/live-2026-12-01-run2.report.html) · [JSON](reports/live-2026-12-01-run2.report.json) |
| 3 | 100 | 0.79 s | 1.64 s | 45 ms | 0 | [HTML](reports/live-2026-12-01-run3.report.html) · [JSON](reports/live-2026-12-01-run3.report.json) |

The median score is 99, above the minimum of 90 in [`speed-budget.json`](speed-budget.json). GitHub shows the HTML reports as source, so download one to view it.

A separate check held the photo request back for 3 seconds. The size grid's top edge was at 464 px both before and after the photo loaded.

## Phone screenshot

The live page at 375 × 812 with M 8.5 / W 10 selected, scrolled to show the grid, the stock message and Add to Bag.

<img src="reports/live-375x812-size-selected.png" width="375" alt="Size grid with M 8.5 selected, sold-out sizes greyed with dashed borders, and the message Only 3 left">

## How sold-out sizes were matched to the stock list

- The stock list is [`Pegasus Size and Stock Snapshot, 8 December 2026.json`](<Pegasus Size and Stock Snapshot, 8 December 2026.json>). [`app/lib/sizes.ts`](app/lib/sizes.ts) imports it and sorts it by `display_order`.
- Each row is one size with its own `sku` and `stock_status`, so there is no second list to join and nothing is matched by size number.
- [`SizePicker.tsx`](app/components/SizePicker.tsx) disables a button when its row says `sold_out`. No size is hard-coded.
- In all 26 rows, `sold_out` agrees with `stock_quantity: 0` and `in_stock: false`.
- On the live page, the 26 buttons have the same SKU order and state as the file: 9 are disabled, with no mismatches.

Sold out (SKU `HV7521-001-` plus the suffix):

| Men's size | 4.5 | 6 | 9 | 10 | 11.5 | 14 | 15 | 15.5 | 16 |
|---|---|---|---|---|---|---|---|---|---|
| Suffix | 045 | 060 | 090 | 100 | 115 | 140 | 150 | 155 | 160 |

## What changed

In commit `985e791`, which is what the live site serves:

- The page reads the 8 December snapshot instead of the older `nike_pegasus_size_stock_…json`.
- All 26 sizes still show. There are now 10 in stock, 7 low stock and 9 sold out (before: 17, 5 and 4).
- M 4.5, 6, 9, 11.5, 14 and 15 became sold out. M 3.5 came back, with 1 left. M 10, 15.5 and 16 stayed sold out.
- Sold-out sizes went from tappable (with an "Out of stock" message) to disabled buttons: grey, dashed border, "Sold out" in place of the women's size, no diagonal line, and skipped by arrow keys, Home and End.
- Every button stays 48 px tall and about 80 px wide at 375 px, above the 44 px minimum.

This README, the reports above and the screenshot were added afterwards, with no app code changes.

## Limits

- `/api/stock` reads a file that ships with the deployment, so on Vercel new stock numbers still need a redeploy until a real stock source replaces it.
- The first HTML carries the stock from build time. The first request after load corrects it.
- Add to Bag enables when a size is selected, but has no click action yet.
- The photos are small placeholder SVGs (under 1 KB each). Real product photos are likely to change the load times, so run Lighthouse again after adding them.
- The first section of `prompt.md` still describes the old sold-out behaviour. Follow [`size-button-states.md`](size-button-states.md) instead.
