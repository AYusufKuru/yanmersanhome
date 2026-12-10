import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/hesap",
        "/sepet",
        "/odeme",
        "/siparis",
        "/ara",
        "/istek-listesi",
        "/stok-bildirimi",
        "/api",
      ],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
