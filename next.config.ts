import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  serverExternalPackages: [
    "playwright-core",
    "@sparticuz/chromium",
    "pdf-parse",
  ],
  devIndicators: false,
};
export default nextConfig;
