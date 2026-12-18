import type { NextConfig } from "next";
import { securityHeaders } from "./lib/security/headers";

const nextConfig: NextConfig = {
  // All document processing happens in the browser — no server runtime config
  // is needed. Kept minimal on purpose.
  reactStrictMode: true,
  // Dev and prod use separate build dirs so a `next dev` session can never
  // corrupt the production build that Start-DocSpace.bat serves.
  distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
  // Security headers (incl. a CSP that blocks sending data anywhere except
  // this site and the OCR model CDN) on every route. See lib/security/headers.ts.
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders() }];
  },
};

export default nextConfig;
