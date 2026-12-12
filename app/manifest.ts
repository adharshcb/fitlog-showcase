import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Fitlog — High-Performance Fitness Tracker",
    short_name: "Fitlog",
    description: "AI-first athletic workout, nutrition, bodyweight, and life tracking dashboard.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#07080B",
    theme_color: "#07080B",
    categories: ["fitness", "health", "sports", "lifestyle", "productivity"],
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
