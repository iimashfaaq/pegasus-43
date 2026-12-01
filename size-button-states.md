# Size button states

Source: `Pegasus Size and Stock Snapshot, 8 December 2026.json`, driven by `stock_status`. All 26 sizes always show. Each button is about 80 × 48 px (4 columns, 8 px gap, 343 px content width), above the 44 × 44 px minimum touch target. Sold-out buttons keep the same size.

| State | Example | Color | Text | Tappable |
|---|---|---|---|---|
| `in_stock` | HV7521-001-095 (142 left) | White fill, dark grey border, black text; selected = black fill, white text | `M 9.5` / `W 11` | Yes |
| `low_stock` | HV7521-001-085 (3 left) | Same as `in_stock`, plus a small amber dot, top right | `M 8.5` / `W 10`; on tap, message line shows `Only 3 left` (from `stock_quantity`) | Yes |
| `sold_out` | HV7521-001-100 (0 left) | Light grey fill, grey text, dashed border | `M 10` / `Sold out` | No. It is a `disabled` button: it cannot be tapped or selected, and arrow keys skip it |

Don't rely on color alone: low stock always shows the "Only N left" text after tap, and sold out always shows the "Sold out" text and the dashed border.
