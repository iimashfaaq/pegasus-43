import { getStock } from "../../lib/stock-source";

// Never prerendered or cached: each request reads the stock source.
export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(await getStock(), { headers: { "Cache-Control": "no-store" } });
}
