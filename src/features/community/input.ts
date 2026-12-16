import type { CommunityAction } from "./types";

const validId = (v: unknown): v is string =>
  typeof v === "string" && /^[1-9]\d{0,18}$/.test(v) && BigInt(v) <= 9223372036854775807n;
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const item = /^[a-z0-9]+(?:-[a-z0-9]+)*\/[1-9]\d{0,2}\/[1-9]\d{0,4}$/;

// A viewing boundary, author or role is never part of a browser command.
export function parseCommunity(raw: unknown): CommunityAction | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const v = raw as Record<string, unknown>;
  const only = (...keys: string[]) => Object.keys(v).every(k => k === "action" || keys.includes(k));
  const { action, id, before } = v;
  if (action === "list" || action === "queue") {
    if (before !== undefined && !validId(before)) return null;
    const cursor = before ? { before } : {};
    if (action === "queue") return only("before") ? { action, ...cursor } : null;
    return only("slug", "before") && typeof v.slug === "string" && v.slug.length <= 100 && slug.test(v.slug)
      ? { action, slug: v.slug, ...cursor } : null;
  }
  if (action === "delete" || action === "report" || action === "hide")
    return only("id") && validId(id) ? { action, id } : null;
  const body = typeof v.body === "string" ? v.body.trim() : "";
  if (!body || body.length > 800 || body.includes("\0")) return null;
  if (action === "edit") return only("id", "body") && validId(id) ? { action, id, body } : null;
  if (action === "create" && only("item", "body", "spoiler") &&
      typeof v.item === "string" && v.item.length <= 110 && item.test(v.item) &&
      typeof v.spoiler === "boolean") {
    return { action, item: v.item, body, spoiler: v.spoiler };
  }
  return null;
}
