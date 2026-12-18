import { sizes } from "../../lib/sizes";
import { getStock } from "../../lib/stock-source";

// Stand-in for a real cart service. It re-checks stock on the server, so a size
// that sold out after the page loaded is refused, and stores nothing.
// Replies: 200 { status: "added" }, 409 { status: "sold_out" }, 400 { status: "invalid" }.
export const dynamic = "force-dynamic";

const known = new Set(sizes.map((s) => s.sku));

export async function POST(req: Request) {
  let sku: unknown;
  try {
    ({ sku } = await req.json());
  } catch {
    sku = undefined;
  }
  if (typeof sku !== "string" || !known.has(sku)) {
    return Response.json({ status: "invalid" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  const level = (await getStock()).find((l) => l.sku === sku);
  if (!level || level.stock_status === "sold_out") {
    return Response.json({ status: "sold_out" }, { status: 409, headers: { "Cache-Control": "no-store" } });
  }
  return Response.json({ status: "added" }, { headers: { "Cache-Control": "no-store" } });
}
