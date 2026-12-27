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
};

export default nextConfig;
