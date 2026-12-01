import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: { dangerouslyAllowSVG: true, contentDispositionType: "inline" },
  // /api/stock reads the snapshot at request time, so ship the file with it.
  outputFileTracingIncludes: { "/api/stock": ["./Pegasus Size and Stock Snapshot, 8 December 2026.json"] },
};

export default nextConfig;
