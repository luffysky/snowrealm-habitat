import type { NextConfig } from "next";
const buildId = (process.env.VERCEL_GIT_COMMIT_SHA || "").slice(0, 12) || "dev";
const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_BUILD_ID: buildId },
  async headers() {
    return [
      { source: "/(.*)", headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "no-referrer" },
      ]},
      // sw.js 與 manifest 永不快取，PWA 每次開都檢查新版
      { source: "/sw.js", headers: [
        { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        { key: "Service-Worker-Allowed", value: "/" },
      ]},
      { source: "/manifest.webmanifest", headers: [
        { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
      ]},
    ];
  },
};
export default nextConfig;
