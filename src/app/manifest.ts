import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Xem Phim AI Mỗi Ngày",
    short_name: "Xem Phim AI",
    description: "Khám phá phim AI nguyên bản, lưu bộ yêu thích và xem tiếp từng tập.",
    lang: "vi",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0d1420",
    theme_color: "#0d1420",
    icons: [
      { src: "/icons/phim-192.png", type: "image/png", sizes: "192x192", purpose: "any" },
      { src: "/icons/phim-512.png", type: "image/png", sizes: "512x512", purpose: "any" },
      { src: "/icons/phim-maskable-512.png", type: "image/png", sizes: "512x512", purpose: "maskable" },
    ],
  };
}
