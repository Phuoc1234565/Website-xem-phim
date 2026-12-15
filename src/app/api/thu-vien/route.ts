import { published } from "@/features/catalog/public";
import { NextRequest, NextResponse } from "next/server";
import { serverClient } from "@/lib/supabase/server";
import { fromRow, toRow, validChange } from "@/features/library/changes";
export const dynamic = "force-dynamic";
const json = (value: unknown, status = 200) =>
  NextResponse.json(value, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
async function identity(req: NextRequest) {
  const db = await serverClient();
  if (!db)
    return { response: json({ error: "Chưa cấu hình tài khoản." }, 503) };
  const { data, error } = await db.auth.getUser();
  if (error || !data.user)
    return { response: json({ error: "Vui lòng đăng nhập lại." }, 401) };
  // Guard in-flight requests across identity changes. Only the verified user owns rows.
  if (req.headers.get("x-library-owner") !== data.user.id)
    return { response: json({ error: "Phiên đã thay đổi." }, 409) };
  return { db, owner: data.user.id };
}
export async function GET(req: NextRequest) {
  const auth = await identity(req);
  if (auth.response) return auth.response;
  const titles = await published();
  const rows = await Promise.all(
    ["saved_titles", "watch_progress"].map((t) =>
      auth.db.from(t).select("*").eq("user_id", auth.owner),
    ),
  );
  if (rows.some((r) => r.error))
    return json({ error: "Chưa tải được thư viện tài khoản." }, 503);
  return json(
    rows
      .flatMap((r) => (r.data ?? []).map(fromRow))
      .filter((c) => validChange(c, titles)),
  );
}
export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (
    !origin ||
    origin !== req.nextUrl.protocol + "//" + req.headers.get("host") ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return json({ error: "Yêu cầu không hợp lệ." }, 403);
  const auth = await identity(req);
  if (auth.response) return auth.response;
  const change: unknown = await req.json().catch(() => null);
  if (!validChange(change, null))
    return json({ error: "Mục thư viện không hợp lệ." }, 400);
  if (!validChange(change, await published()))
    return json({ error: "Mục hiện không được phát hành." }, 410);
  const saved = change.kind === "saved",
    table = saved ? "saved_titles" : "watch_progress";
  const { error } = await auth.db
    .from(table)
    .upsert(toRow(change, auth.owner), {
      onConflict: saved
        ? "user_id,title_slug"
        : "user_id,title_slug,season_number,episode_number",
    });
  if (error) return json({ error: "Chưa ghi được thay đổi." }, 503);
  // A stale upsert can be skipped by the trigger. Acknowledge the actual winning row.
  let query = auth.db
    .from(table)
    .select("*")
    .eq("user_id", auth.owner)
    .eq("title_slug", change.slug);
  if (change.kind === "progress")
    query = query
      .eq("season_number", change.season)
      .eq("episode_number", change.episode);
  const result = await query.single();
  return result.error
    ? json({ error: "Chưa xác nhận được dữ liệu." }, 503)
    : json(fromRow(result.data));
}
