import { getStock } from "../../lib/stock-source";

// Never prerendered: each function run reads the stock source.
export const dynamic = "force-dynamic";

// The Vercel CDN keeps a reply for 5 s (and serves it stale for 10 s more while
// it refreshes), so many pollers or a flood of requests cost one function run
// every few seconds. Browsers do not cache it. Stock is at most ~15 s old, which
// matches the client's 15 s poll.
const CACHE = "public, max-age=0, s-maxage=5, stale-while-revalidate=10";

export async function GET() {
  return Response.json(await getStock(), { headers: { "Cache-Control": CACHE } });
}
