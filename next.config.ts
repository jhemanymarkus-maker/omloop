import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Versie van deze deployment: de app ververst zijn offline-kopie alleen als die verandert.
  env: { NEXT_PUBLIC_VERSIE: process.env.VERCEL_DEPLOYMENT_ID ?? process.env.VERCEL_GIT_COMMIT_SHA ?? "lokaal" },
  async headers() {
    return [
      {
        // De service worker mag nooit uit de browsercache komen,
        // anders krijgt de app geen updates meer.
        source: "/sw.js",
        headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }],
      },
    ];
  },
};

export default nextConfig;
