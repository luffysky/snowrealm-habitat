import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SnowRealm Habitat 萬物寄居所",
    short_name: "Habitat",
    description: "送給重要的人，不只是一張賀卡，而是一個世界。",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#faf5ea",
    theme_color: "#24443a",
    lang: "zh-TW",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
