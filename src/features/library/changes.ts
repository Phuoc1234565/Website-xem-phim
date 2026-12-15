import { available, titles } from "../catalog/catalog";
import type { Progress } from "./storage";
type Version = { slug: string; updatedAt: number; id: string };
export type Change = Version &
  (
    | { kind: "saved"; saved: boolean }
    | ({ kind: "progress"; season: number; episode: number } & Progress)
  );
export const keyOf = (c: Change) =>
  c.kind === "saved" ? c.slug : c.slug + "/" + c.season + "/" + c.episode;
export function compare(a: Version, b: Version) {
  return a.updatedAt - b.updatedAt || (a.id > b.id ? 1 : a.id < b.id ? -1 : 0);
}
export function validChange(
  input: unknown,
  data: typeof titles | null = titles,
): input is Change {
  if (!input || typeof input !== "object") return false;
  const c = input as Change;
  if (
    typeof c.slug !== "string" ||
    !/^[a-z0-9][a-z0-9-]{0,127}$/.test(c.slug) ||
    (data && !data.some((t) => t.slug === c.slug)) ||
    !Number.isSafeInteger(c.updatedAt) ||
    c.updatedAt <= 0 ||
    c.updatedAt > 8.64e15 ||
    typeof c.id !== "string" ||
    !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(c.id)
  )
    return false;
  if (c.kind === "saved") return typeof c.saved === "boolean";
  return (
    c.kind === "progress" &&
    Number.isSafeInteger(c.season) &&
    c.season > 0 &&
    Number.isSafeInteger(c.episode) &&
    c.episode > 0 &&
    (!data ||
      data.some(
        (t) =>
          t.slug === c.slug &&
          available(t).some(
            (e) => e.season === c.season && e.number === c.episode,
          ),
      )) &&
    Number.isFinite(c.durationSeconds) &&
    c.durationSeconds > 0 &&
    Number.isFinite(c.positionSeconds) &&
    c.positionSeconds >= 0 &&
    c.positionSeconds <= c.durationSeconds &&
    typeof c.completed === "boolean"
  );
}
type Row = {
  title_slug: string;
  updated_at: string;
  change_id: string;
  saved?: boolean;
  season_number?: number;
  episode_number?: number;
  position_seconds?: number;
  duration_seconds?: number;
  completed_at?: string | null;
};
export function fromRow(r: Row): Change {
  const v = {
    slug: r.title_slug,
    updatedAt: Date.parse(r.updated_at),
    id: r.change_id,
  };
  return typeof r.saved === "boolean"
    ? { ...v, kind: "saved", saved: r.saved }
    : {
        ...v,
        kind: "progress",
        season: r.season_number!,
        episode: r.episode_number!,
        positionSeconds: r.position_seconds!,
        durationSeconds: r.duration_seconds!,
        completed: !!r.completed_at,
      };
}
export function toRow(c: Change, owner: string): Row & { user_id: string } {
  const common = {
    user_id: owner,
    title_slug: c.slug,
    updated_at: new Date(c.updatedAt).toISOString(),
    change_id: c.id,
  };
  return c.kind === "saved"
    ? { ...common, saved: c.saved }
    : {
        ...common,
        season_number: c.season,
        episode_number: c.episode,
        position_seconds: c.positionSeconds,
        duration_seconds: c.durationSeconds,
        completed_at: c.completed ? common.updated_at : null,
      };
}
