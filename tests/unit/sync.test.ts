import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  accountItems,
  enterAccount,
  leaveAccount,
  stage,
  syncAccount,
  syncStatus,
} from "../../src/features/library/account-store";
import type { Change } from "../../src/features/library/changes";
const saved: Change = {
  kind: "saved",
  slug: "after-zero",
  saved: true,
  updatedAt: 200,
  id: "00000000-0000-4000-8000-000000000001",
};
beforeEach(() => {
  vi.stubGlobal("window", Object.assign(new EventTarget(), { setTimeout }));
  const cache = new Map<string, string>();
  vi.stubGlobal("sessionStorage", {
    getItem: (k: string) => cache.get(k) ?? null,
    setItem: (k: string, v: string) => cache.set(k, v),
    removeItem: (k: string) => cache.delete(k),
  });
});
afterEach(() => {
  leaveAccount();
  vi.unstubAllGlobals();
});
it("phản hồi tới sau đăng xuất không đi sang tài khoản kế tiếp", async () => {
  let reply!: (r: Response) => void;
  const fetcher = vi.fn(
    () =>
      new Promise<Response>((resolve) => {
        reply = resolve;
      }),
  );
  vi.stubGlobal("fetch", fetcher);
  enterAccount("test-A");
  stage(saved);
  const work = syncAccount();
  leaveAccount();
  enterAccount("test-B");
  reply(Response.json(saved));
  await work;
  expect(accountItems()).toEqual([]);
  expect(sessionStorage.getItem("phimai:v2:account:test-A")).toBeNull();
});
it("xác nhận lưu đến muộn giữ thao tác bỏ lưu mới hơn", async () => {
  let reply!: (r: Response) => void;
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            reply = resolve;
          }),
      )
      .mockResolvedValueOnce(Response.json([saved])),
  );
  enterAccount("test-A");
  stage(saved);
  const work = syncAccount();
  const removed = { ...saved, saved: false, updatedAt: 201 };
  stage(removed);
  reply(Response.json(saved));
  await work;
  expect(accountItems()).toEqual([removed]);
  expect(syncStatus()).toBe("Chờ đồng bộ");
});

it("mục vừa ẩn không chặn đồng bộ phim khác", async () => {
  const other = { ...saved, slug: "phim-khac" };
  const request = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 410 }))
    .mockResolvedValueOnce(Response.json(other))
    .mockResolvedValueOnce(Response.json([other]))
    .mockResolvedValueOnce(Response.json(saved))
    .mockResolvedValueOnce(Response.json([saved, other]));
  vi.stubGlobal("fetch", request);
  enterAccount("test-A");
  stage(saved);
  stage(other);
  await syncAccount();
  expect(request).toHaveBeenCalledTimes(3);
  expect(syncStatus()).toContain("đang ẩn");
  await syncAccount();
  expect(request).toHaveBeenCalledTimes(5);
  expect(syncStatus()).toBe("Đã đồng bộ");
});
