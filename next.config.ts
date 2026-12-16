import type { NextConfig } from "next";
const config: NextConfig = {
  async headers() {
    return [{
      source: "/sw.js",
      headers: [
        { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'; object-src 'none'" },
      ],
    }];
  },
  images: { localPatterns: [{ pathname: "/art/**" }] },
  outputFileTracingExcludes: { "/**": [".editorial-media/**/*", "test-results/**/*"], "next-server": [".editorial-media/**/*","test-results/**/*"] },
  devIndicators: false,
  logging: { incomingRequests: { ignore: [/\/auth\/callback/] } },
};
export default config;
