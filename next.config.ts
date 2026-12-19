import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";
// Vercel's preview toolbar (comments) loads from vercel.live. Production does not need it.
const isPreview = process.env.VERCEL_ENV === "preview";
const live = isPreview ? " https://vercel.live" : "";

// 'unsafe-inline' scripts: the page is prerendered as static HTML, so it cannot
// carry a per-request nonce for Next's inline bootstrap scripts. Moving to nonces
// would make every request dynamic and cost load time. There is no user input on
// the page, which is what makes inline scripts dangerous.
// Vercel Web Analytics loads /_vercel/insights/script.js and posts to
// /_vercel/insights/* on this origin, so 'self' covers it. Its dev build loads
// from va.vercel-scripts.com.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval' https://va.vercel-scripts.com" : ""}${live}`,
  `style-src 'self' 'unsafe-inline'${live}`,
  `img-src 'self' data: blob:${isPreview ? " https://vercel.live https://vercel.com" : ""}`,
  `font-src 'self'${isPreview ? " https://vercel.live https://assets.vercel.com" : ""}`,
  `connect-src 'self'${isDev ? " ws: https://va.vercel-scripts.com" : ""}${isPreview ? " https://vercel.live wss://ws-us3.pusher.com" : ""}`,
  `frame-src ${isPreview ? "https://vercel.live" : "'none'"}`,
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  // /api/stock and /api/bag read the snapshot at request time, so ship the file with them.
  outputFileTracingIncludes: {
    "/api/stock": ["./Pegasus Size and Stock Snapshot, 8 December 2026.json"],
    "/api/bag": ["./Pegasus Size and Stock Snapshot, 8 December 2026.json"],
  },
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
