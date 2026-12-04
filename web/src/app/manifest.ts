import type { MetadataRoute } from "next";

/**
 * Web app manifest: lets phones add AevumPay to the home screen and open it full screen,
 * on the black frame, like an app. Icons are the forest loop on lime (public/icons).
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "AevumPay",
    short_name: "AevumPay",
    description: "Pay anyone by @name in stablecoins. No gas, no wallet address.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0d120a",
    theme_color: "#0d120a",
    categories: ["finance"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Send", url: "/send", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Request", url: "/request", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
