export type Progress = {
  positionSeconds: number;
  durationSeconds: number;
  updatedAt: number;
  completed: boolean;
};
const prefix = "xamn:v1:";
export const progressKey = (slug: string, season: number, episode: number) =>
  prefix + "progress:" + slug + "/" + season + "/" + episode;
export const clampPosition = (position: number, duration: number) =>
  Number.isFinite(position) && Number.isFinite(duration)
    ? Math.max(0, Math.min(position, duration))
    : 0;
export function parseProgress(raw: string | null): Progress | null {
  try {
    const p = JSON.parse(raw ?? "null");
    if (
      !p ||
      !Number.isFinite(p.positionSeconds) ||
      !Number.isFinite(p.durationSeconds) ||
      p.durationSeconds <= 0 ||
      !Number.isFinite(p.updatedAt) ||
      p.updatedAt <= 0 ||
      typeof p.completed !== "boolean"
    )
      return null;
    return {
      ...p,
      positionSeconds: clampPosition(p.positionSeconds, p.durationSeconds),
    };
  } catch {
    return null;
  }
}
export function readProgress(key: string) {
  try {
    return parseProgress(localStorage.getItem(key));
  } catch {
    return null;
  }
}
export function saveProgress(key: string, p: Progress) {
  try {
    localStorage.setItem(key, JSON.stringify(p));
    window.dispatchEvent(new Event("library-change"));
  } catch {
    /* Storage can be disabled. */
  }
}
export function readSaved(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(prefix + "library") ?? "[]");
    return Array.isArray(value)
      ? value.filter((s: unknown) => typeof s === "string")
      : [];
  } catch {
    return [];
  }
}
export function toggleSaved(slug: string) {
  const saved = readSaved();
  try {
    localStorage.setItem(
      prefix + "library",
      JSON.stringify(
        saved.includes(slug)
          ? saved.filter((s) => s !== slug)
          : [...saved, slug],
      ),
    );
    window.dispatchEvent(new Event("library-change"));
    return true;
  } catch {
    return false;
  }
}
export function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener("library-change", cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener("library-change", cb);
  };
}
export function clock(seconds: number) {
  const n = Math.floor(Math.max(0, seconds));
  return Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
}
