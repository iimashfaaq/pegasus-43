"use client";

import { useEffect } from "react";

// Shown if anything on the page throws while rendering, instead of a blank screen.
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="error-page" data-testid="error-page">
      <h1 className="title">Something went wrong</h1>
      <p>The page didn&apos;t load properly. Your connection may have dropped.</p>
      <button type="button" className="add-btn" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
