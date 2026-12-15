import "server-only";
import { serverClient } from "@/lib/supabase/server";
import type { Desk } from "./types";

export const managed = () => process.env.EDITORIAL_ENABLED === "true";
export class EditorialError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}
export const unavailable = () =>
  new EditorialError("Chưa kết nối được kho biên tập.", 503);
export const denied = () =>
  new EditorialError("Bạn không có quyền thực hiện thao tác này.", 403);
const messages: Record<string, string> = {
  invalid: "Kiểm tra tên phim, mùa, tập, năm và tên tập.",
  conflict: "Phiên bản đã thay đổi. Hãy tải lại trước khi thao tác.",
  rights:
    "Bổ sung quyền, bằng chứng, thông tin bản dựng và xác nhận đã xem thử.",
  captions: "Phụ đề không khớp với bản dựng.",
  expired: "Quyền phát hành đã hết hạn.",
  future: "Chưa đến giờ phát đã xác nhận.",
  date: "Ngày giờ không hợp lệ.",
  revision: "Chọn một bản đã phát hành khác.",
  feedback: "Cần ghi lý do trả về.",
  reason: "Chọn lý do trước khi xác nhận.",
  source: "Nguồn không hợp lệ hoặc chưa được phân công.",
};
type Client = NonNullable<Awaited<ReturnType<typeof serverClient>>>;
export async function rpc<T>(client: Client, cmd: object): Promise<T> {
  const { data, error } = await client.rpc("editorial_action", { cmd });
  if (error) {
    if (error.code === "42501") throw denied();
    if (Object.hasOwn(messages, error.message))
      throw new EditorialError(
        messages[error.message],
        error.message === "conflict" ? 409 : 422,
      );
    throw unavailable();
  }
  return data;
}
export async function staff() {
  if (!managed())
    throw new EditorialError("Khu quản trị chưa được cấu hình.", 503);
  const client = await serverClient();
  if (!client || !process.env.EDITORIAL_GATEWAY) throw unavailable();
  const { data, error } = await client.auth.getUser();
  if (error || !data.user)
    throw new EditorialError("Vui lòng đăng nhập bằng tài khoản nhân sự.", 401);
  const desk = await rpc<Desk>(client, { action: "desk" });
  if (
    !desk ||
    desk.actor !== data.user.id ||
    !["editor", "admin"].includes(desk.role)
  )
    throw denied();
  return { client, desk };
}
export const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
export function failure(err: unknown) {
  const problem = err instanceof EditorialError ? err : unavailable();
  return Response.json(
    { error: problem.message },
    { status: problem.status, headers },
  );
}
