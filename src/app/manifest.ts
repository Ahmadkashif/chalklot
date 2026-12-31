import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest { return { name: "Chalklot", short_name: "Chalklot", start_url: "/app", display: "standalone", background_color: "#FAFCF7", theme_color: "#17603F", icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png" }] }; }
