import type { MetadataRoute } from "next";
import { nl } from "@/lib/i18n/nl";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: nl.app.naam,
    short_name: nl.app.naam,
    description: nl.app.omschrijving,
    lang: "nl",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0a0a0c",
    theme_color: "#0a0a0c",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
