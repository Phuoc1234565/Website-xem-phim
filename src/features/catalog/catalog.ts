export type Source = { kind: "original"; url: string } | { kind: "missing" };
export type Episode = { number: number; name: string; source: Source };
export type Title = {
  slug: string;
  name: string;
  aliases: string[];
  art: string;
  genre: string;
  season: string;
  year: number;
  description: string;
  episodes: Episode[];
};
export const featured: Title = {
  slug: "after-zero",
  name: "After Zero",
  aliases: ["Ngày Số 0", "mạt thế thức tỉnh dị năng", "Ren Tsukishiro"],
  art: "/art/after-zero.webp",
  genre: "Mạt thế",
  season: "Đông", year: 2026,
  description: "Sau Ngày Số 0, Ren Tsukishiro thức tỉnh dị năng hạng F: nghe trước 10 giây. Một mệnh lệnh khó hiểu của hệ thống dẫn cậu đến Hina Kurose và khu trú ẩn 07.",
  episodes: [
    { number: 1, name: "The First Knock", source: { kind: "original", url: "/media/after-zero-1.mp4" } },
    { number: 2, name: "Shelter 07", source: { kind: "original", url: "/media/after-zero-2.mp4" } },
  ],
};
export const titles: Title[] = [
  featured,
  {
    slug: "after-the-last-bell",
    name: "After the Last Bell",
    aliases: ["Sau tiếng chuông cuối", "ngôn tình học đường"],
    art: "/art/after-the-last-bell.webp", genre: "Ngôn tình học đường", season: "Đông", year: 2026,
    description: "Một cuốn sổ nhặt được sau giờ học khiến hai người chưa từng nói chuyện bắt đầu để lại lời nhắn cho nhau mỗi ngày.",
    episodes: [],
  },
  {
    slug: "heavens-ninth-gate",
    name: "Heaven’s Ninth Gate",
    aliases: ["Cửu Thiên Môn", "tu tiên tiên hiệp"],
    art: "/art/heavens-ninth-gate.webp", genre: "Tu tiên", season: "Đông", year: 2026,
    description: "Một kiếm tu mất linh căn nhìn thấy cánh cổng thứ chín mà cả tông môn phủ nhận từng tồn tại.",
    episodes: [],
  },
];
export const normalize = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase().trim();
export type Filters = Partial<Record<"q" | "genre" | "season" | "year", string>>;
export function getTitles(f: Filters = {}) {
  const q = normalize(f.q || "");
  return titles.filter((t) =>
    [t.name, t.genre, ...t.aliases].some((n) => normalize(n).includes(q)) &&
    (!f.genre || t.genre === f.genre) &&
    (!f.season || t.season === f.season) &&
    (!f.year || String(t.year) === f.year),
  );
}
export const getTitle = (slug: string) => titles.find((t) => t.slug === slug);
export const getEpisodes = (slug: string, season: number) =>
  season === 1 ? (getTitle(slug)?.episodes ?? []) : [];
export const getEpisode = (slug: string, season: number, number: number) =>
  getEpisodes(slug, season).find((e) => e.number === number);
export const watchPath = (slug: string, n: number) => "/xem/" + slug + "/1/" + n;
export const sourceLabel = (s: Source) => s.kind === "original" ? "Phim AI nguyên bản · Vietsub" : "Chưa có nguồn";
