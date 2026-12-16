import type { FilmQuestion } from "./types";
import { readBoundedJson } from "../../lib/read-json";

function fields(value: unknown, keys: string[]): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every(k => Object.hasOwn(value, k));
}
const ordinal = (n: unknown): n is number =>
  typeof n === "number" && Number.isSafeInteger(n) && n > 0;

export function parseQuestion(value: unknown): FilmQuestion | null {
  if (!fields(value, ["slug", "through", "question"])) return null;
  const { slug, question, through } = value;
  if (typeof slug !== "string" || slug.length > 100 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) ||
      typeof question !== "string" || !question.trim() || question.length > 300) return null;
  if (through === null) return { slug, question: question.trim(), through };
  if (!fields(through, ["season", "episode"]) ||
      !ordinal(through.season) || !ordinal(through.episode)) return null;
  return { slug, question: question.trim(), through: { season: through.season, episode: through.episode } };
}

export async function readQuestion(request: Request) {
  return readBoundedJson(request, 4096, parseQuestion);
}

// Shared by all guests and members on this single-process demo. Never key a
// limit on a raw cookie, user-provided identity or untrusted forwarded address.
export function createLimiter(max: number, intervalMs: number) {
  let until = 0, count = 0;
  return (now: number) => {
    if (now >= until) {
      until = now + intervalMs;
      count = 0;
    }
    return ++count <= max ? 0 : Math.ceil((until - now) / 1000);
  };
}
