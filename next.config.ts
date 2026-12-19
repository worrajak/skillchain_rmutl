import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // service worker ต้องไม่ถูก cache ไม่งั้นแก้แล้วเครื่องผู้ใช้ไม่อัปเดต
  // (ตามคู่มือ PWA ของ Next.js · node_modules/next/dist/docs/01-app/02-guides/progressive-web-apps.md)
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
};

export default nextConfig;
