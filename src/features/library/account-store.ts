import { Change, compare, keyOf, validChange } from "./changes";

type Item = { change: Change; pending: boolean };
type Session = {
  owner: string;
  items: Map<string, Item>;
  controller: AbortController;
  timer?: number;
  task?: Promise<void>;
  again: boolean;
  paused?: boolean;
};
let active: Session | null = null;
let status = "";
export const accountOwner = () => active?.owner ?? null;
export const syncStatus = () => status;
const notify = () => window.dispatchEvent(new Event("library-change"));
const cacheKey = (owner: string) => "phimai:v2:account:" + owner;
function persist(s: Session) {
  try {
    sessionStorage.setItem(
      cacheKey(s.owner),
      JSON.stringify([...s.items.values()]),
    );
  } catch {
    /* In-memory fallback for the current tab. */
  }
}
export function leaveAccount(clear = true) {
  if (active) {
    active.controller.abort();
    clearTimeout(active.timer);
    if (clear) {
      try {
        sessionStorage.removeItem(cacheKey(active.owner));
      } catch {}
    }
  }
  active = null;
  status = "";
  notify();
}
export function enterAccount(owner: string) {
  if (active?.owner === owner) return;
  leaveAccount();
  const items = new Map<string, Item>();
  try {
    const data = JSON.parse(sessionStorage.getItem(cacheKey(owner)) ?? "[]");
    for (const row of data) {
      if (validChange(row?.change, null) && typeof row.pending === "boolean")
        items.set(keyOf(row.change), row);
    }
  } catch {}
  active = { owner, items, controller: new AbortController(), again: false };
  status = "Đang tải thư viện…";
  notify();
}
export function accountItems() {
  return Array.from(active?.items.values() ?? [], (item) => item.change);
}
export function accountItem(key: string) {
  return active?.items.get(key)?.change;
}
export function pauseAccount(owner: string) {
  const s = active;
  if (!s || s.owner !== owner) return;
  s.paused = true;
  clearTimeout(s.timer);
  s.controller.abort();
}
export function resumeAccount(owner: string) {
  const s = active;
  if (!s || s.owner !== owner) return;
  s.paused = false;
  s.controller = new AbortController();
  schedule(s);
}
async function request(s: Session, change?: Change) {
  const result = await fetch("/api/thu-vien", {
    method: change ? "POST" : "GET",
    cache: "no-store",
    signal: AbortSignal.any([s.controller.signal, AbortSignal.timeout(5000)]),
    headers: { "x-library-owner": s.owner, "Content-Type": "application/json" },
    body: change ? JSON.stringify(change) : undefined,
  });
  if (change && result.status === 410) return null;
  if (!result.ok) throw new Error("library unavailable");
  return result.json();
}
function accept(s: Session, c: Change) {
  if (!validChange(c, null)) throw new Error("invalid library response");
  const key = keyOf(c),
    local = s.items.get(key);
  if (!local || compare(c, local.change) >= 0)
    s.items.set(key, { change: c, pending: false });
}
export async function syncAccount() {
  const s = active;
  if (!s || s.paused || navigator.onLine === false) return;
  if (s.task) {
    s.again = true;
    return s.task;
  }
  s.task = syncSession(s);
  return s.task;
}
async function syncSession(s: Session) {
  try {
    let unavailable = false;
    for (const { change, pending } of [...s.items.values()]) {
      if (!pending) continue;
      const result = await request(s, change);
      if (active !== s || s.paused) return;
      // A hidden episode must not block newer changes to other titles.
      if (result === null) {
        unavailable = true;
        continue;
      }
      accept(s, result);
      persist(s);
    }
    const snapshot = await request(s);
    if (active !== s || s.paused) return;
    if (!Array.isArray(snapshot)) throw new Error("invalid snapshot");
    for (const change of snapshot) accept(s, change);
    status = unavailable
      ? "Chưa đồng bộ một số mục đang ẩn. Sẽ thử lại khi có thể."
      : [...s.items.values()].some((v) => v.pending)
        ? "Chờ đồng bộ"
        : "Đã đồng bộ";
    persist(s);
  } catch {
    if (active === s)
      status = "Chưa đồng bộ. Bạn vẫn có thể xem và lưu trên thiết bị.";
  } finally {
    s.task = undefined;
    if (active === s) {
      notify();
      if (s.again) {
        s.again = false;
        schedule(s);
      }
    }
  }
}
function schedule(s: Session) {
  clearTimeout(s.timer);
  s.timer = window.setTimeout(() => void syncAccount(), 300);
}
export function stage(change: Change) {
  const s = active;
  if (!s || navigator.onLine === false || !validChange(change, null)) return false;
  const old = s.items.get(keyOf(change));
  if (old && compare(change, old.change) <= 0) return true;
  s.items.set(keyOf(change), { change, pending: true });
  persist(s);
  status = "Chờ đồng bộ";
  notify();
  schedule(s);
  return true;
}
export function nextVersion(key: string) {
  return {
    updatedAt: Math.max(Date.now(), (accountItem(key)?.updatedAt ?? 0) + 1),
    id: crypto.randomUUID(),
  };
}
