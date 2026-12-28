import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

/**
 * Web app manifest: makes Scout installable on phones and computers.
 * Served at /manifest.webmanifest and linked automatically by Next.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: `${site.name} — The professional network for athletes`,
    short_name: site.name,
    description: site.tagline,
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#f5f1e8",
    theme_color: "#f5f1e8",
    lang: "en",
    categories: ["sports", "social"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
