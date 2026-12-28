import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  outputFileTracingRoot: projectRoot,
  // Native module: keep it out of the server bundle so the .node binary loads.
  serverExternalPackages: ["better-sqlite3"],
  // Hide the floating Next.js "N" dev badge. It never shows in production.
  devIndicators: false,
  async headers() {
    return [
      {
        // Browsers should check for a new service worker on every visit.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        ],
      },
    ];
  },
};

export default nextConfig;
