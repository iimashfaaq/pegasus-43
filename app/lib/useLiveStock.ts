"use client";

import { useEffect, useState } from "react";
import { applyStock, type SizeStock } from "./stock";

export const POLL_MS = 15_000;
const TIMEOUT_MS = 10_000;

// Polls /api/stock once on load, then POLL_MS after each reply, so slow requests
// never overlap. Pauses while the tab is hidden. A failed request keeps the last
// good stock.
export function useLiveStock(initial: SizeStock[]): SizeStock[] {
  const [sizes, setSizes] = useState(initial);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let request: AbortController | undefined;
    let stopped = false;

    const poll = async () => {
      clearTimeout(timer);
      if (stopped || document.hidden || request) return;
      const controller = (request = new AbortController());
      const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
      try {
        const res = await fetch("/api/stock", { cache: "no-store", signal: controller.signal });
        if (!res.ok) throw new Error(`stock request failed: ${res.status}`);
        const levels = await res.json();
        if (!stopped) setSizes((prev) => applyStock(prev, levels));
      } catch {
        // Keep the last good stock and try again on the next tick.
      } finally {
        clearTimeout(timeout);
        request = undefined;
        if (!stopped) timer = setTimeout(poll, POLL_MS);
      }
    };

    // Coming back to the tab refreshes straight away.
    document.addEventListener("visibilitychange", poll);
    poll();

    return () => {
      stopped = true;
      clearTimeout(timer);
      request?.abort();
      document.removeEventListener("visibilitychange", poll);
    };
  }, []);

  return sizes;
}
