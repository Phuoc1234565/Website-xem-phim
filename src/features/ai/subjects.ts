import "server-only";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { join } from "node:path";
import { available, type Title } from "../catalog/catalog";
import { releases, type ReviewedRelease } from "./notes";

export type PublicEpisode = ReturnType<typeof available>[number];

// GĐ4's public URL binds the immutable (item, rev). Local MP4s have no
// revision, so check the reviewed bytes too. No path comes from a request.
export async function matchesRelease(film: Title, ep: PublicEpisode, release: ReviewedRelease) {
  const source = ep.sources[0];
  if (film.slug !== release.slug || ep.season !== release.season ||
      ep.number !== release.episode || source?.kind !== "mp4") return false;
  const key = [release.slug, release.season, release.episode, release.rev].join("/");
  if (source.url === "/media/ban/" + key + "/video.mp4" &&
      source.id === "film-" + key.replaceAll("/", "-")) return true;

  const local = release.local;
  if (!local || source.id !== local.id || source.url !== "/media/" + local.id + ".mp4")
    return false;
  try {
    const hash = createHash("sha256");
    const file = join(process.cwd(), "public", "media", local.id + ".mp4");
    for await (const bytes of createReadStream(file)) hash.update(bytes);
    return hash.digest("hex") === local.sha256;
  } catch {
    return false;
  }
}

export async function hasMonster(film: Title) {
  for (const ep of available(film)) {
    for (const release of releases) {
      if (release.notes.some(n => n.subject === "monster") &&
          await matchesRelease(film, ep, release)) return true;
    }
  }
  return false;
}
