"use client";

import { accountOwner } from "../library/account-store";
import type { CommentPage, CommunityAction } from "./types";

export async function community(
  action: CommunityAction,
  signal?: AbortSignal,
): Promise<CommentPage | { ok: true }> {
  if (!navigator.onLine) throw new Error("Hãy kết nối mạng để sử dụng thảo luận.");
  const owner = accountOwner();
  const timeout = AbortSignal.timeout(12000);
  const response = await fetch("/api/thao-luan", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Community-Viewer": owner ?? "guest" },
    body: JSON.stringify(action),
    cache: "no-store",
    signal: signal ? AbortSignal.any([timeout, signal]) : timeout,
  }).catch(() => {
    throw new Error("Không kết nối được với thảo luận. Hãy kiểm tra mạng và thử lại.");
  });
  const data = await response.json().catch(() => null);
  if (owner !== accountOwner()) throw new Error("Phiên đã thay đổi. Hãy tải lại trang.");
  if (!response.ok || !data) {
    throw new Error(data?.error || "Thảo luận tạm thời không khả dụng.");
  }
  return data;
}
