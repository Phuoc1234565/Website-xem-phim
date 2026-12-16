import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { supabaseConfig } from "./lib/supabase/config";

// These responses precede the App Router, so its error boundaries cannot
// supply a way back. Keep all markup static, including the retry target.
function catalogError(status: 404 | 503) {
  const retry = status === 503;
  const message = retry
    ? "Tạm thời chưa tải được danh mục"
    : "Không tìm thấy phim hoặc tập";
  return new NextResponse(
    `<!doctype html><html lang="vi"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="icon" href="/icon.svg" type="image/svg+xml">
    <title>${message} · Xem Phim AI Mỗi Ngày</title>
    <style>body{background:#0d1420;color:#fff4e5;font:1.125rem/1.5 system-ui;padding:8%}
    h1{font-size:1.6rem}a{display:inline-block;color:#ffad9c;padding:.7em 0;margin-right:1.5em}
    a:focus-visible{outline:3px solid #ffe6c3;outline-offset:4px}</style></head>
    <body><main><h1>${message}</h1>
    ${retry ? '<a href="">Thử lại</a>' : ""}
    <a href="/kham-pha">Khám phá phim AI →</a></main></body></html>`,
    {
      status,
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Type": "text/html; charset=utf-8",
        ...(retry ? { "Retry-After": "5" } : {}),
      },
    },
  );
}

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  // Check before streaming the document. A late notFound() can carry HTTP 200.
  if (path.startsWith("/anime/") || path.startsWith("/xem/")) {
    if (process.env.EDITORIAL_ENABLED !== "true") return NextResponse.next();
    const config = supabaseConfig();
    if (!config) return catalogError(503);
    const db = createServerClient(config.url, config.key, {
      cookies: { getAll: () => [], setAll: () => {} },
    });
    const item = path.split("/").slice(2).join("/");
    const watch = path.startsWith("/xem/");
    try {
      const { data, error } = await db.rpc("editorial_action", {
        cmd: { action: "visible", item },
      });
      if (error) return catalogError(503);
      if (!data || watch !== item.includes("/")) return catalogError(404);
      return NextResponse.next();
    } catch {
      return catalogError(503);
    }
  }
  if (path.startsWith("/media/")) {
    return process.env.EDITORIAL_ENABLED === "true"
      ? new NextResponse(null, {
          status: 404,
          headers: { "Cache-Control": "private, no-store" },
        })
      : NextResponse.next();
  }
  let response = NextResponse.next({ request });
  const config = supabaseConfig();
  if (config) {
    const client = createServerClient(config.url, config.key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(items, headers) {
          for (const { name, value } of items) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of items)
            response.cookies.set(name, value, options);
          for (const [name, value] of Object.entries(headers))
            response.headers.set(name, value);
        },
      },
    });
    await client.auth.getClaims();
  }
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
export const config = {
  matcher: [
    "/anime/:path*",
    "/xem/:path*",
    "/tai-khoan/:path*",
    "/auth/:path*",
    "/api/thu-vien",
    "/api/thao-luan",
    "/quan-tri/:path*",
    "/api/quan-tri/:path*",
    "/media/after-zero-1.mp4",
    "/media/after-zero-2.mp4",
  ],
};
