export type Captions =
  | { kind: "none" }
  | { kind: "burned-in"; language: string }
  | { kind: "webvtt"; language: string; label: string; url: string };
export type Source = {
  id: string;
  label: string;
  url: string;
  rights: "project" | "licensed";
  captions: Captions;
} & ({ kind: "mp4" } | { kind: "hls" } | { kind: "embed" } | { kind: "external" });
export type Episode = {
  number: number;
  name: string;
  language: string;
  duration?: number;
  status: "draft" | "scheduled" | "released";
  scheduledAt?: string;
  sources: Source[];
};
export type Season = { number: number; name?: string; episodes: Episode[] };
export type Title = {
  slug: string;
  name: string;
  aliases: string[];
  art: string;
  genre: string;
  season: string;
  year: number;
  status: "Đã phát hành" | "Chưa phát hành" | "Hoàn tất";
  description: string;
  tagline?: string;
  seasons: Season[];
};
