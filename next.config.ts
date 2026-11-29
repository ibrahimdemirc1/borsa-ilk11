import type { NextConfig } from "next";

const config: NextConfig = {
  // Görsel üretiminde kullanılan fontlar sunucu paketine dahil edilsin
  outputFileTracingIncludes: { "/**": ["./assets/fonts/**"] },
  images: { remotePatterns: [{ hostname: "pbs.twimg.com" }] },
};
export default config;
