import type { Episode, Source, Title } from "./types";
import { validSource, validateCatalog } from "./validation";
export type { Episode, Source, Title, Season } from "./types";

function original(id: string, number: number, name: string, language: string): Episode {
  return { number, name, language, status: "released", sources: [{
    id, kind: "mp4", label: "Phim AI nguyên bản", rights: "project",
    url: "/media/" + id + ".mp4", captions: { kind: "burned-in", language: "vi" },
  }] };
}
const catalog: Title[] = [{
  slug: "after-zero",
  name: "After Zero",
  status: "Đã phát hành",
  aliases: ["Ngày Số 0", "mạt thế thức tỉnh dị năng", "Ren Tsukishiro"],
  art: "/art/after-zero.webp",
  genre: "Mạt thế",
  season: "Đông", year: 2026,
  description: "Sau Ngày Số 0, Ren Tsukishiro thức tỉnh dị năng hạng F: nghe trước 10 giây. Một mệnh lệnh khó hiểu của hệ thống dẫn cậu đến Hina Kurose và khu trú ẩn 07.",
  seasons: [{ number: 1, episodes: [
    original("after-zero-1", 1, "Tiếng gõ đầu tiên", "Quan Thoại"),
    original("after-zero-2", 2, "Khu trú ẩn 07", "Quan Thoại"),
  ] }],
  },
  {
    slug: "after-the-last-bell",
    name: "After the Last Bell",
    status: "Chưa phát hành",
    aliases: ["Sau tiếng chuông cuối", "ngôn tình học đường"],
    art: "/art/after-the-last-bell.webp", genre: "Ngôn tình học đường", season: "Đông", year: 2026,
    description: "Aoyama Haruto và Tachibana Mio là bạn thuở nhỏ. Cả hai xa nhau khi gia đình Mio phải chuyển đi. Nhiều năm sau, Haruto nhận ra cô bạn cũ ngay trong lớp mình: Mio chính là học sinh mới chuyển đến.",
    seasons: [],
  },
  {
    slug: "heavens-ninth-gate",
    name: "Heaven’s Ninth Gate",
    aliases: ["Heaven's Ninth Gate", "Cửu Thiên Môn", "tu tiên tiên hiệp"],
    art: "/art/heavens-ninth-gate.webp", genre: "Tu tiên", season: "Đông", year: 2026,
    description: "Tựa phim tu tiên đang phát triển. Chưa công bố tập phim trong bản này.",
    status: "Chưa phát hành", seasons: [],
  },
];
validateCatalog(catalog);
export function publicTitles(data: Title[]) {
  return data.map(t => ({ ...t, seasons: t.seasons.map(season => ({
    ...season, episodes: season.episodes.filter(e => e.status !== "draft")
      .map(e => ({ ...e, sources: e.status === "released" ? e.sources.filter(validSource) : [] }))
      .sort((a,b) => a.number - b.number),
  })).filter(s => s.episodes.length).sort((a,b) => a.number - b.number) }));
}
export const titles = publicTitles(catalog);
export const featured = titles[0];
export const normalize = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase().trim();
export type Filters = Partial<Record<"q" | "genre" | "season" | "year" | "status", string>>;
export function getTitles(f: Filters = {}, data = titles) {
  const q = normalize(f.q || "");
  return data.filter((t) =>
    [t.name, t.genre, ...t.aliases].some((n) => normalize(n).includes(q)) &&
    (!f.genre || t.genre === f.genre) &&
    (!f.season || t.season === f.season) &&
    (!f.status || t.status === f.status) &&
    (!f.year || String(t.year) === f.year),
  );
}
export const getTitle = (slug: string) => titles.find((t) => t.slug === slug);
export const getSeason = (slug: string, n: number) => getTitle(slug)?.seasons.find(s => s.number === n);
export const getEpisodes = (slug: string, season: number) => getSeason(slug, season)?.episodes ?? [];
export const playable = (e: Episode) => e.status === "released" && e.sources.some(validSource);
export const available = (t: Title) => t.seasons.flatMap(s =>
  s.episodes.filter(playable).map(e => ({ ...e, season: s.number })));
export const getEpisode = (slug: string, season: number, number: number) =>
  getEpisodes(slug, season).find(e => e.number === number && playable(e));
export const watchPath = (slug: string, n: number, season = 1) => "/xem/" + slug + "/" + season + "/" + n;
export function subtitleLabel(s: Source) {
  const c = s.captions;
  if (c.kind === "none") return "Không phụ đề";
  if (c.kind === "webvtt") return c.label;
  return c.language === "vi" ? "Vietsub" : "Phụ đề " + c.language;
}
