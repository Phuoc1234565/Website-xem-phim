import type { Source, Title } from "./types";

const identifier = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const local = /^\/media\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*\.(mp4|m3u8|vtt)$/;
const text = (s: string) => typeof s === "string" && !!s.trim();
export function validSource(s: Source) {
  if (!s || !text(s.id) || !identifier.test(s.id) || !text(s.label) ||
      !text(s.url) || !["project", "licensed"].includes(s.rights)) return false;
  const c = s.captions;
  if (!c || !["burned-in","none","webvtt"].includes(c.kind)) return false;
  if (c.kind !== "none" && !text(c.language)) return false;
  if (c.kind === "webvtt") {
    if (!text(c.label) || !text(c.url) || local.exec(c.url)?.[1] !== "vtt" ||
        !["mp4","hls"].includes(s.kind)) return false;
  } else if ("url" in c || "label" in c || (c.kind === "none" && "language" in c)) return false;
  switch (s.kind) {
    case "mp4": return local.exec(s.url)?.[1] === "mp4";
    case "hls": return local.exec(s.url)?.[1] === "m3u8";
    case "embed": return /^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{11}$/.test(s.url);
    case "external": return /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(s.url);
    default: return false;
  }
}

export function validDate(value: string) {
  if (!/^\d{4}-\d\d-\d\dT([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d+)?)?(Z|[+-]([01]\d|2[0-3]):[0-5]\d)$/.test(value) ||
      !Number.isFinite(Date.parse(value))) return false;
  const day = value.slice(0,10);
  return new Date(day).toISOString().startsWith(day);
}

export function validateCatalog(data: Title[]) {
  const keys = new Set<string>();
  function unique(key: string, valid: boolean) {
    if (!valid || keys.has(key)) throw new Error("Dữ liệu sai hoặc trùng tại " + key);
    keys.add(key);
  }
  const positive = (n: number) => Number.isSafeInteger(n) && n > 0;
  for (const t of data) {
    unique(t.slug, text(t.slug) && identifier.test(t.slug) && text(t.name) && positive(t.year));
    for (const season of t.seasons) {
      const path = t.slug + "/" + season.number;
      unique(path, positive(season.number));
      for (const e of season.episodes) {
        unique(path + "/" + e.number, positive(e.number) && text(e.name) && text(e.language) &&
          ["draft","released","scheduled"].includes(e.status) &&
          (e.duration === undefined || (Number.isFinite(e.duration) && e.duration > 0)) &&
          (e.scheduledAt === undefined || validDate(e.scheduledAt)) &&
          (e.status !== "released" || e.sources.length > 0));
        for (const s of e.sources) unique("source:" + s.id, validSource(s));
      }
    }
  }
}
