import type { MetadataRoute } from "next";

/**
 * Web app manifest: lets phones install Sorz to the home screen and open it
 * full screen, without the browser bar. Served at /manifest.webmanifest.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sorz",
    short_name: "Sorz",
    description:
      "Track your subscriptions and free trials, see what you spend, and split shared plans with friends.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    // The grey page behind the tiles, so the splash screen matches the app.
    background_color: "#f4f4f5",
    theme_color: "#f4f4f5",
    categories: ["finance", "productivity"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
