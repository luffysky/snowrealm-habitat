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
    // 不劫持連結：避免 Android 把 OAuth callback / 登入連結自動開去 PWA，
    // 造成 web 與 PWA session 分家、選了帳號又要重選。
    // @ts-expect-error handle_links 尚不在 Next 型別內
    handle_links: "not-preferred",
    launch_handler: { client_mode: "navigate-existing" },
  };
}
