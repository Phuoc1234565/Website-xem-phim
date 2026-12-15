import type { NextConfig } from "next";
const config: NextConfig = {
  images: { localPatterns: [{ pathname: "/art/**" }] },
  outputFileTracingExcludes: { "/**": [".editorial-media/**/*", "test-results/**/*"], "next-server": [".editorial-media/**/*","test-results/**/*"] },
  devIndicators: false,
  logging: { incomingRequests: { ignore: [/\/auth\/callback/] } },
};
export default config;
