import "server-only";
import { available, normalize, watchPath, type Title } from "../catalog/catalog";
import type { FilmAnswer, FilmQuestion, Milestone } from "./types";
import { releases, type Note, type ReviewedRelease } from "./notes";
import { matchesRelease, type PublicEpisode } from "./subjects";
import { selectId, type Selector } from "./selector";

const unknown: FilmAnswer = {
  kind: "unknown", text: "Chưa có đủ thông tin trong phạm vi bạn đã xem.",
};
const compare = (a: Milestone, b: Milestone) => a.season - b.season || a.episode - b.episode;
const position = (e: PublicEpisode) => ({ season: e.season, episode: e.number });
const at = (episodes: PublicEpisode[], mark: Milestone) =>
  episodes.find(ep => compare(position(ep), mark) === 0);

function wording(question: string) {
  return normalize(question).replace(/[.,?!:…–—-]/g, " ").replace(/\s+/g, " ").trim()
    .replace(/^(?:(?:ban |hay )?(?:cho (?:minh|toi) (?:hoi |biet )?|giup (?:minh|toi) )|hay )/, "")
    .replace(/ (?:nhe|voi|vay|a|giup minh|giup toi)$/, "");
}

function askWithin(text: string, through: Milestone) {
  // Consume at most one explicit tuple. Remaining text must match a full
  // reviewed question, so extra claims, instructions or other tuples fail closed.
  const ref = /\b(?:(?:trong|o|tai|cua) )?(?:mua (\d+) )?tap (?:thu )?(\d+)\b/;
  const match = ref.exec(text);
  const target = match ? {
    season: match[1] ? Number(match[1]) : through.season,
    episode: Number(match[2]),
  } : null;
  if (target && compare(target, through) > 0) return null;
  const rest = text.replace(ref, " ").replace(/\s+/g, " ").trim();
  const summary = /^(?:tom tat(?: noi dung| phim| lai)?|noi dung(?: chinh)?(?: la gi)?|ke lai(?: noi dung)?|co gi|co chuyen gi|chuyen gi (?:da )?xay ra|da xay ra chuyen gi|noi ve (?:gi|dieu gi)|dien bien(?: chinh)?(?: la gi)?)$/.test(rest);
  return { rest, summary, target: target ?? (summary ? through : null) };
}

function intro(film: Title, episodes: PublicEpisode[]): FilmAnswer {
  const languages = [...new Set(episodes.map(ep => ep.language))].join(", ");
  const vi = episodes.some(ep => ep.sources.some(s => s.captions.kind !== "none" && s.captions.language === "vi"));
  return {
    kind: "intro",
    text: film.name + " thuộc thể loại " + film.genre + ", có thoại " + languages +
      (vi ? " và có Vietsub." : ". Chưa có thông tin về Vietsub."),
  };
}

type Options = {
  read: () => Promise<Title[]>;
  select: Selector;
  reviewed?: ReviewedRelease[];
  timeoutMs?: number;
};
type Candidate = { note: Note; release: ReviewedRelease };

// Only explicit confirmation selects a boundary. Neither account identity nor
// playback history can confer access to material outside the public projection.
export async function answerFilm(input: FilmQuestion, options: Options): Promise<FilmAnswer | null> {
  const { slug, through } = input;
  const readFilm = async () => (await options.read()).find(t => t.slug === slug);
  const film = await readFilm();
  if (!film || !available(film).length) return null;
  const episodes = available(film);
  const text = wording(input.question);
  if (/^(?:gioi thieu(?: ve)? phim(?: nay)?|phim(?: nay)? (?:co (?:vietsub|phu de tieng viet)(?: khong)?|(?:noi |dung )?(?:tieng|ngon ngu) gi|(?:thuoc )?the loai gi))$/.test(text)) {
    const current = await readFilm();
    if (!current || !available(current).length) return null;
    return intro(current, available(current));
  }
  if (!through || !at(episodes, through)) return unknown;
  const ask = askWithin(text, through);
  if (!ask || (ask.target && !at(episodes, ask.target))) return unknown;

  const candidates: Candidate[] = [];
  for (const release of options.reviewed ?? releases) {
    if (release.slug !== slug || compare(release, through) > 0 ||
        (ask.target && compare(release, ask.target) !== 0)) continue;
    const ep = at(episodes, release);
    if (!ep || !(await matchesRelease(film, ep, release))) continue;
    for (const note of release.notes) {
      if (note.matches === "summary" ? ask.summary : note.matches.test(ask.rest))
        candidates.push({ note, release });
    }
  }
  if (!candidates.length) return unknown;
  const selected = candidates.sort((a, b) => compare(b.release, a.release)).slice(0, 4);
  const id = await selectId({
    intent: ask.summary ? "summary" : "fact",
    evidence: selected.map(({ note }) => ({ id: note.id, text: note.text })),
  }, options.select, options.timeoutMs);
  const match = selected.find(c => c.note.id === id);
  if (!match || selected.filter(c => c.note.id === id).length !== 1) return unknown;

  // Read again without React memoization after the asynchronous selector.
  // Revalidate both the boundary and the cited episode (they can differ).
  const current = await readFilm();
  if (!current) return null;
  const visible = available(current);
  const cited = at(visible, match.release);
  const oldMark = at(episodes, through)!;
  const mark = at(visible, through);
  if (!mark || mark.sources[0].url !== oldMark.sources[0].url ||
      mark.sources[0].id !== oldMark.sources[0].id ||
      !cited || !(await matchesRelease(current, cited, match.release))) return unknown;
  return {
    kind: "answer", text: match.note.text,
    citation: { ...position(cited), href: watchPath(slug, cited.number, cited.season) },
  };
}
