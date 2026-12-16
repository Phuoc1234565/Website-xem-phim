import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { serverClient } from "@/lib/supabase/server";
import { managed, rpc, unavailable } from "../editorial/server";
import type { Published } from "../editorial/types";
import { publicTitles, titles, type Title } from "./catalog";
import { validateCatalog } from "./validation";

function assemble(rows: Published[]) {
  const films = new Map<string, Title>();
  for (const row of rows) {
    const base = "/media/ban/" + row.id + "/" + row.rev + "/";
    // Most recently released visible episode supplies the title fields.
    let film = films.get(row.slug);
    if (!film) {
      film = {
        slug: row.slug,
        name: row.title,
        art: base + "poster.webp",
        genre: row.genre,
        year: row.year,
        season: row.quarter,
        status: "Đã phát hành",
        description: row.description,
        aliases: titles.find((t) => t.slug === row.slug)?.aliases ?? [],
        seasons: [],
      };
      films.set(row.slug, film);
    }
    let season = film.seasons.find((s) => s.number === row.season);
    if (!season) {
      season = { number: row.season, episodes: [] };
      film.seasons.push(season);
    }
    season.episodes.push({
      number: row.episode,
      name: row.name,
      language: row.language,
      status: "released",
      scheduledAt: row.scheduledAt || undefined,
      sources: [
        {
          id: "film-" + row.id.replaceAll("/", "-") + "-" + row.rev,
          kind: "mp4",
          url: base + "video.mp4",
          rights: row.rights,
          label: "Bản phát chính thức",
          captions:
            row.captions === "webvtt"
              ? {
                  kind: "webvtt",
                  label: "Vietsub",
                  language: "vi",
                  url: base + "sub.vtt",
                }
              : row.captions === "burned-in"
                ? { kind: "burned-in", language: "vi" }
                : { kind: "none" },
        },
      ],
    });
  }
  const data = [...films.values()].sort(
    (a, b) => Number(b.slug === "after-zero") - Number(a.slug === "after-zero"),
  );
  validateCatalog(data);
  return publicTitles(data);
}

// React cache deduplicates within a render only. Never fall back on a managed read error.
export async function readPublished(): Promise<Title[]> {
  await connection();
  if (!managed()) return titles;
  const db = await serverClient();
  if (!db) throw unavailable();
  const rows = await rpc<Published[]>(db, { action: "catalog" });
  if (!Array.isArray(rows)) throw unavailable();
  return assemble(rows);
}

export const published = cache(readPublished);
