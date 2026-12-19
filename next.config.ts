import type { NextConfig } from "next";
import {
  PRIVATE_HEADERS,
  PRIVATE_PATH_PATTERNS,
  SECURITY_HEADERS,
} from "./lib/security-headers";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: SECURITY_HEADERS.map((header) => ({ ...header })),
      },
      ...PRIVATE_PATH_PATTERNS.map((source) => ({
        source,
        headers: PRIVATE_HEADERS.map((header) => ({ ...header })),
      })),
    ];
  },
};

export default nextConfig;
