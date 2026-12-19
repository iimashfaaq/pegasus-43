import { sizes } from "../../lib/sizes";
import { bagCap } from "../../lib/stock";
import { getStock } from "../../lib/stock-source";

// Stand-in for a real cart service. The bag itself lives in the shopper's browser;
// this checks that the quantity they want of one size is allowed right now and
// stores nothing. Body: { sku, qty } where qty is the total wanted of that size.
// Replies: 200 { status: "added", qty }, 409 { status: "sold_out" },
// 409 { status: "limit", max }, 400 { status: "invalid" }.
export const dynamic = "force-dynamic";

const known = new Set(sizes.map((s) => s.sku));
const noStore = { "Cache-Control": "no-store" };

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {}
  // Any JSON is accepted by req.json(), including null or a number: check the shape.
  const { sku, qty } = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
  if (typeof sku !== "string" || !known.has(sku) || !Number.isInteger(qty) || (qty as number) < 1) {
    return Response.json({ status: "invalid" }, { status: 400, headers: noStore });
  }

  const level = (await getStock()).find((l) => l.sku === sku);
  const max = level ? bagCap(level) : 0;
  if (max === 0) return Response.json({ status: "sold_out" }, { status: 409, headers: noStore });
  if ((qty as number) > max) return Response.json({ status: "limit", max }, { status: 409, headers: noStore });
  return Response.json({ status: "added", qty }, { headers: noStore });
}
