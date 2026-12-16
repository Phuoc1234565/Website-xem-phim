import { communityEnabled } from "@/features/community/config";
import { parseCommunity } from "@/features/community/input";
import { headers } from "@/features/editorial/server";
import { readBoundedJson } from "@/lib/read-json";
import { serverClient } from "@/lib/supabase/server";

const fail = (status: number, error: string) => Response.json({ error }, { status, headers });
const unavailable = () => fail(503, "Thảo luận tạm thời không khả dụng. Hãy thử lại sau.");

function databaseError(message: string) {
  switch (message) {
    case "denied": return fail(403, "Bạn không có quyền thực hiện thao tác này.");
    case "missing": return fail(404, "Tập phim hoặc bình luận không còn hiển thị.");
    case "invalid": return fail(400, "Kiểm tra nội dung và bỏ thông tin cá nhân hoặc mã truy cập.");
    case "duplicate": return fail(409, "Bạn đã gửi nội dung này rồi.");
    case "rate": return fail(429, "Bạn gửi quá nhanh. Hãy chờ một phút rồi thử lại.");
    case "spoiler": return fail(403, "Hãy xem hết tập này và chờ đồng bộ trước khi bình luận về nội dung.");
    default: return unavailable();
  }
}

export async function POST(request: Request) {
  if (!communityEnabled()) return unavailable();
  if (request.headers.get("origin") !== new URL(request.url).protocol + "//" + request.headers.get("host"))
    return fail(403, "Nguồn yêu cầu không hợp lệ.");
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json")
    return fail(415, "Cần gửi dữ liệu JSON.");
  const cmd = await readBoundedJson(request, 8192, parseCommunity);
  if (typeof cmd === "number") return fail(cmd, "Kiểm tra mốc tập và nội dung từ 1 đến 800 ký tự.");
  try {
    const db = await serverClient();
    if (!db) return unavailable();
    const { data: { user }, error: authError } = await db.auth.getUser();
    if (authError && authError.name !== "AuthSessionMissingError")
      return fail(401, "Chưa xác minh được phiên. Hãy đăng nhập lại.");
    if (!user && cmd.action !== "list") return fail(401, "Hãy đăng nhập để tiếp tục.");
    // Reject a stale tab after a session switch. This hint cannot select a DB identity.
    const viewer = request.headers.get("x-community-viewer");
    if (viewer !== null && viewer !== (user?.id ?? "guest"))
      return fail(409, "Phiên đã thay đổi. Hãy tải lại trang.");
    const { data, error } = await db.rpc("community_action", {
      cmd: { ...cmd, gateway: process.env.EDITORIAL_GATEWAY },
    });
    if (error) return databaseError(error.message);
    if (!data) return unavailable();
    return Response.json(data, { headers });
  } catch {
    return unavailable();
  }
}
