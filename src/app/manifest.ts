import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "KBS Digital Checklist & Monitoring System",
    short_name: "KBS Checklist",
    description: "Formulir digital berbasis QR Code untuk operasional KBS",
    start_url: "/",
    display: "standalone",
    background_color: "#EFF2F6",
    theme_color: "#EFF2F6",
    orientation: "portrait-primary",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
