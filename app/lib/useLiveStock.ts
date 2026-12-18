"use client";

import { useCallback, useEffect, useState } from "react";
import { applyStock, parseStockLevels, type SizeStock, type StockLevel } from "./sizes";

export const POLL_MS = 15_000;
const MAX_POLL_MS = 120_000;
const TIMEOUT_MS = 10_000;
// After this many failed polls in a row, the page says stock may be out of date.
const STALE_AFTER_FAILURES = 2;

export type LiveStock = {
  sizes: SizeStock[];
  // true when the shopper may be looking at old stock: offline, or polls failing.
  stale: boolean;
  // Apply stock learnt elsewhere, such as a "sold out" reply from the bag.
  apply: (levels: StockLevel[]) => void;
};

// Polls /api/stock only while this tab is open and visible: once on load, then
// after each reply, so slow requests never overlap. The wait starts at POLL_MS
// and doubles, up to MAX_POLL_MS, while stock is unchanged or requests fail.
// Polling stops while the tab is hidden or the device is offline, and restarts
// at once when either ends. A failed or malformed reply keeps the last good stock.
export function useLiveStock(initial: SizeStock[]): LiveStock {
  const [sizes, setSizes] = useState(initial);
  const [failures, setFailures] = useState(0);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let request: AbortController | undefined;
    let stopped = false;
    let delay = POLL_MS;
    let last = "";
    let failed = 0;

    const poll = async () => {
      clearTimeout(timer);
      if (stopped || document.hidden || !navigator.onLine || request) return;
      const controller = (request = new AbortController());
      const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
      try {
        const res = await fetch("/api/stock", { cache: "no-store", signal: controller.signal });
        if (!res.ok) throw new Error(`stock request failed: ${res.status}`);
        const levels = parseStockLevels(await res.json());
        if (!levels) throw new Error("stock reply is malformed");
        const body = JSON.stringify(levels);
        // Unchanged stock: wait longer before asking again.
        delay = body === last ? Math.min(delay * 2, MAX_POLL_MS) : POLL_MS;
        last = body;
        failed = 0;
        if (!stopped) {
          setFailures(0);
          setSizes((prev) => applyStock(prev, levels));
        }
      } catch {
        failed += 1;
        delay = Math.min(delay * 2, MAX_POLL_MS);
        if (!stopped) setFailures(failed);
      } finally {
        clearTimeout(timeout);
        request = undefined;
        if (!stopped) timer = setTimeout(poll, delay);
      }
    };

    // Back on the tab or back online: refresh straight away at the base rate.
    const resume = () => {
      delay = POLL_MS;
      poll();
    };
    const onOnline = () => {
      setOffline(false);
      resume();
    };
    const onOffline = () => {
      setOffline(true);
      clearTimeout(timer);
    };

    setOffline(!navigator.onLine);
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    poll();

    return () => {
      stopped = true;
      clearTimeout(timer);
      request?.abort();
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const apply = useCallback((levels: StockLevel[]) => setSizes((prev) => applyStock(prev, levels)), []);

  return { sizes, stale: offline || failures >= STALE_AFTER_FAILURES, apply };
}
