import type { FilmQuestion } from "./types";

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

// Enforce the same limit even on chunked requests without Content-Length.
export async function readQuestion(request: Request) {
  const limit = 4096;
  if (Number(request.headers.get("content-length")) > limit) return 413;
  const reader = request.body?.getReader();
  if (!reader) return 400;
  const bytes = new Uint8Array(limit);
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (length + value.length > limit) {
        void reader.cancel().catch(() => {});
        return 413;
      }
      bytes.set(value, length);
      length += value.length;
    }
    const json = new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, length));
    return parseQuestion(JSON.parse(json)) ?? 400;
  } catch {
    return 400;
  } finally {
    reader.releaseLock();
  }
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
