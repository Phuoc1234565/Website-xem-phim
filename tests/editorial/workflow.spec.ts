import { test, expect, type Page, type Browser } from "@playwright/test";
import { playAndSeek, resumed } from "../video";
import type { Desk } from "../../src/features/editorial/types";

const title = "Vệt sáng mẫu",
  slug = "vet-sang-mau",
  item = slug + "/2/1",
  watch = "/xem/" + item;
const evidence = "Hồ sơ riêng Z-985 Đối chiếu quyền";
const api = "/api/quan-tri";
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const input = (page: Page, name: string) =>
  page.getByLabel(name, { exact: true });
const save = async (page: Page, name = "Lưu nháp") => {
  await button(page, name).click();
  await expect(
    page.getByText("Đã lưu bản nháp.", { exact: true }),
  ).toBeVisible();
};
const send = async (page: Page) => {
  await button(page, "Gửi duyệt").click();
  await expect(page.getByText("Đã gửi duyệt.")).toBeVisible();
};
async function actor(browser: Browser, role: string, width = 1280) {
  const p = await browser.newPage({ viewport: { width, height: 860 } });
  await p.goto("/tai-khoan?next=%2Fquan-tri");
  await input(p, "Email").fill(role + "@example.test");
  await input(p, "Mật khẩu").fill(process.env.EDITORIAL_TEST_PASSWORD!);
  await button(p, "Đăng nhập").click();
  await expect(p).toHaveURL(/\/quan-tri$/);
  if (role !== "member") await expect(p.locator(".studio")).toBeVisible();
  return p;
}
async function openRow(p: Page) {
  await p.goto("/quan-tri");
  await p.locator(".records button").filter({ hasText: title }).click();
  await expect(input(p, "Tên tập")).toBeVisible();
}
async function fit(p: Page, file: string) {
  await p.evaluate(() => document.fonts.ready);
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBe(true);
  await p.screenshot({
    path: test.info().outputPath(file + ".png"),
    fullPage: true,
  });
}
async function post(p: Page, action: string, version: number, extra = {}) {
  return p.request.post(api, {
    headers: { Origin: new URL(p.url()).origin },
    data: { action, item, version, ...extra },
  });
}
async function askSummary(
  p: Page,
  { film = "after-zero", season = 1, episode = 2, status = 200 } = {},
) {
  const res = await p.request.post("/api/ai/hoi-phim", {
    headers: { Origin: "http://127.0.0.1:3257" },
    data: {
      slug: film,
      through: { season, episode },
      question: "Tóm tắt tập " + episode,
    },
  });
  expect(res.status()).toBe(status);
  expect(res.headers()["cache-control"]).toContain("no-store");
  const body = await res.json();
  expect(JSON.stringify(body)).not.toContain(evidence);
  expect(JSON.stringify(body)).not.toContain("test-pattern");
  if (body.kind === "answer") {
    expect(body.citation).toEqual({
      season, episode, href: "/xem/" + film + "/" + season + "/" + episode,
    });
  } else expect(body).not.toHaveProperty("citation");
  return body;
}

async function absent(p: Page) {
  await askSummary(p, { film: slug, season: 2, episode: 1, status: 404 });
  for (const path of [
    "/",
    "/kham-pha",
    "/lich-phat",
    "/tu-phim",
    "/api/danh-muc",
  ]) {
    const res = await p.request.get(path);
    expect(res.ok()).toBe(true);
    expect(await res.text()).not.toContain(slug);
  }
  for (const path of [
    watch,
    "/anime/" + slug,
    "/api/quan-tri/preview/test-pattern/video.mp4",
    "/api/quan-tri/preview/test-pattern/poster.webp",
    "/api/quan-tri/preview/test-pattern/sub.vtt",
    "/media/ban/" + item + "/9/video.mp4",
  ]) {
    expect((await p.request.get(path)).status(), path).toBe(404);
  }
}

test("biên tập, trả về, duyệt, sửa, quay lui và ẩn", async ({
  browser,
  page,
}) => {
  const editor = await actor(browser, "editor", 360);
  await button(editor, "Tạo nháp").focus();
  await editor.keyboard.press("Enter");
  for (const [label, value] of [
    ["Tên phim", title],
    ["Slug phim", slug],
    ["Số mùa", "2"],
    ["Tên tập", "Bản đầu"],
    ["Mô tả phim", "Mô tả thử nghiệm"],
    ["Thể loại", "Thử nghiệm"],
    ["Ngôn ngữ thoại", "Tiếng Việt"],
    ["Bản dựng", "Bản 1"],
  ]) {
    await input(editor, label).fill(value);
  }
  await editor.getByLabel("Nguồn MP4").selectOption("test-pattern");
  await save(editor);
  await fit(editor, "editor-360");
  await playAndSeek(editor, 4);
  await editor.getByRole("checkbox").check();
  await save(editor);
  await button(editor, "Gửi duyệt").click();
  await expect(
    editor.getByRole("alert").filter({ hasText: "Bổ sung quyền" }),
  ).toBeVisible();
  await absent(page);
  expect((await page.request.get(api)).status()).toBe(401);
  const member = await actor(browser, "member");
  await expect(member.getByText(/không có quyền/)).toBeVisible();
  expect((await post(member, "save", 0)).status()).toBe(403);
  expect((await member.request.get(api)).status()).toBe(403);
  const second = await actor(browser, "second");
  expect(await (await second.request.get(api)).text()).not.toContain(title);
  expect(
    (
      await post(second, "save", 2, {
        body: {
          title,
          name: "Đề xuất khác",
          genre: "Kịch",
          description: "Bản thử",
          language: "Tiếng Việt",
          quarter: "Hạ",
          year: 2026,
          cut: "1",
          asset: "",
          rights: "",
          captions: "none",
          expires: "",
          scheduledAt: "",
          evidence: "",
          checked: false,
        },
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await second.request.get(api + "/preview/test-pattern/video.mp4")
    ).status(),
  ).toBe(404);
  await second.close();
  await editor.getByLabel("Loại quyền").selectOption("project");
  await input(editor, "Bằng chứng nội bộ").fill(evidence);
  await save(editor);
  await send(editor);
  for (const op of ["publish", "hide", "rollback"])
    expect((await post(editor, op, 4)).status()).toBe(403);
  const admin = await actor(browser, "admin", 390);
  await admin.getByRole("button", { name: /Hàng chờ duyệt/ }).click();
  await fit(admin, "queue-390");
  await admin.locator(".records button").filter({ hasText: title }).click();
  await expect(
    admin.getByRole("textbox", { name: "Bằng chứng nội bộ" }),
  ).toHaveValue(evidence);
  await input(admin, "Yêu cầu chỉnh sửa").fill("Làm rõ bản dựng");
  await admin.getByLabel("Lý do").selectOption("metadata");
  await button(admin, "Trả về").click();
  await expect(admin.getByText("Đã trả về biên tập.")).toBeVisible();
  await openRow(editor);
  await expect(editor.getByText(/Làm rõ bản dựng/)).toBeVisible();
  await input(editor, "Bản dựng").fill("Bản dựng 1A");
  await save(editor);
  await send(editor);
  await openRow(admin);
  await admin.setViewportSize({ width: 1280, height: 860 });
  await fit(admin, "review-1280");
  await button(admin, "Phát hành").click();
  await expect(admin.getByText("Đã phát hành.", { exact: true })).toBeVisible();
  const catalog = await (await page.request.get("/api/danh-muc")).text();
  expect(catalog).toContain(title);
  expect(catalog).not.toContain(evidence);
  expect(catalog).not.toContain("test-pattern");
  const sample = await askSummary(page, { film: slug, season: 2, episode: 1 });
  expect(sample.kind).toBe("unknown");
  await page.goto("/lich-phat");
  await page.locator(".airing").filter({ hasText: title }).click();
  await button(page, "Thêm vào tủ phim").click();
  await page.locator("#tap-1").click();
  await expect(page).toHaveURL(new RegExp(watch + "$"));
  await playAndSeek(page, 5);
  await expect(page.locator("track")).toHaveCount(1);
  const src = await page.locator("video").getAttribute("src");
  const range = await page.request.get(src!, {
    headers: { Range: "bytes=20-99" },
  });
  expect(range.status()).toBe(206);
  expect((await range.body()).length).toBe(80);
  await page.reload();
  await resumed(page, 5);
  await member.goto(watch);
  await playAndSeek(member, 3);
  await expect
    .poll(async () =>
      member.evaluate(async () => {
        const key = Object.keys(sessionStorage).find((k) =>
          k.startsWith("phimai:v2:account:"),
        );
        return (
          !!key &&
          JSON.parse(sessionStorage.getItem(key)!).some(
            (entry: {
              change: { slug: string; positionSeconds: number };
              pending: boolean;
            }) =>
              entry.change.slug === "vet-sang-mau" &&
              entry.change.positionSeconds === 3 &&
              !entry.pending,
          )
        );
      }),
    )
    .toBe(true);
  await member.reload();
  await resumed(member, 3);
  await openRow(editor);
  await input(editor, "Tên tập").fill("Bản hai");
  await save(editor, "Lưu thành nháp mới");
  await page.reload();
  await expect(page.getByRole("heading", { name: /Bản đầu/ })).toBeVisible();
  await send(editor);
  const { items } = await (await admin.request.get(api)).json();
  const record = items.find((i: { id: string }) => i.id === item);
  const results = await Promise.all([
    post(admin, "publish", record.version),
    post(admin, "publish", record.version),
  ]);
  expect(results.map((r) => r.status()).sort()).toEqual([200, 409]);
  await page.reload();
  await expect(page.getByRole("heading", { name: /Bản hai/ })).toBeVisible();
  await resumed(page, 5);
  expect((await page.request.get(src!)).status()).toBe(404);
  await openRow(admin);
  await admin
    .getByLabel("Phiên bản khôi phục")
    .selectOption(String(record.live));
  await admin.getByLabel("Lý do").selectOption("quality");
  await button(admin, "Quay lui").click();
  await expect(admin.getByText("Đã khôi phục bản phát.")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: /Bản đầu/ })).toBeVisible();
  await resumed(page, 5);
  await admin.getByLabel("Lý do").selectOption("rights");
  await button(admin, "Ẩn tập").click();
  await expect(admin.getByText("Đã ẩn tập.")).toBeVisible();
  await absent(page);
  await page.goto("/kham-pha");
  const query = page.getByRole("textbox", { name: "Tên phim hoặc mô tả" });
  await query.fill(title);
  await query.press("Enter");
  await expect(page.getByRole("status")).toHaveText("0 kết quả");
  await expect(page.locator(".cover")).toHaveCount(0);
  await page.goto("/");
  await expect(page.getByText(title)).toHaveCount(0);
  await expect(page.locator('a[href*="' + slug + '"]')).toHaveCount(0);
  expect((await page.goto(watch))?.status()).toBe(404);
  await page.getByRole("link", { name: /Khám phá phim AI/ }).click();
  await expect(page).toHaveURL(/\/kham-pha$/);
  expect((await page.request.get(src!)).status()).toBe(404);
  await page.goto("/tu-phim");
  await expect(page.getByText("Tủ phim còn trống")).toBeVisible();
  await button(admin, "Nhật ký").click();
  await expect(
    admin.locator("article").filter({ hasText: "Phát hành · " + item }),
  ).toHaveCount(2);
  await expect(admin.locator(".records")).not.toContainText(evidence);
  await expect(admin.locator(".records")).not.toContainText("@example.test");
  await Promise.all([member.close(), editor.close(), admin.close()]);
});

test("hai tập seed, ẩn chặn tệp cũ và khôi phục đúng mốc", async ({
  browser,
  page,
}) => {
  const admin = await actor(browser, "admin");
  const seed = "after-zero/1/1";
  const answer = await askSummary(page, { episode: 1 });
  expect(answer.kind).toBe("answer");
  const url = "/media/ban/" + seed + "/1/video.mp4";
  await page.goto("/xem/" + seed);
  await playAndSeek(page, 12);
  await expect(page.locator("track")).toHaveCount(0);
  expect((await page.request.get("/media/after-zero-1.mp4")).status()).toBe(
    404,
  );
  expect(
    (
      await page.request.get(url, { headers: { Range: "bytes=0-31" } })
    ).status(),
  ).toBe(206);
  expect(
    (await post(admin, "hide", 1, { item: seed, reason: "quality" })).status(),
  ).toBe(200);
  const hidden = await askSummary(page, { episode: 1 });
  expect(hidden.kind).toBe("unknown");
  expect(hidden.text).not.toContain(answer.text);
  expect((await page.request.get(url)).status()).toBe(404);
  expect((await page.reload())?.status()).toBe(404);
  await page.goto("/");
  await expect(
    page.getByRole("link", { name: "Xem tập 2", exact: true }).first(),
  ).toBeVisible();
  await expect(page.locator('a[href="/xem/after-zero/1/1"]')).toHaveCount(0);
  expect(
    (
      await post(admin, "rollback", 2, {
        item: seed,
        rev: 1,
        reason: "correction",
      })
    ).status(),
  ).toBe(200);
  await page.goto("/xem/" + seed);
  await resumed(page, 12);
  expect(await askSummary(page, { episode: 1 })).toEqual(answer);
  await admin.close();
});

test("GĐ5 · bản nháp không ảnh hưởng ghi chú, bản mới không kế thừa ghi chú khi chưa rà", async ({
  browser, page,
}) => {
  const editor = await actor(browser, "editor");
  const admin = await actor(browser, "admin");
  const seed = "after-zero/1/2";
  const original = await askSummary(page);
  expect(original.kind).toBe("answer");
  const desk: Desk = await (await editor.request.get(api)).json();
  const row = desk.items.find((entry) => entry.id === seed)!;
  const reviewed = row.history.find((entry) => entry.rev === row.live)!;
  const body = {
    ...reviewed.body,
    asset: "test-pattern",
    captions: "webvtt",
    cut: "Bảng màu kiểm thử",
    evidence,
  };
  const save = await post(editor, "save", row.version, { item: seed, body });
  expect(save.status()).toBe(200);
  expect(await askSummary(page)).toEqual(original);
  const submit = await post(editor, "submit", row.version + 1, { item: seed });
  expect(submit.status()).toBe(200);
  const publish = await post(admin, "publish", row.version + 2, { item: seed });
  expect(publish.status()).toBe(200);
  const unreviewed = await askSummary(page);
  expect(unreviewed.kind).toBe("unknown");
  expect(unreviewed.text).not.toContain(original.text);
  const rollback = await post(admin, "rollback", row.version + 3, {
    item: seed, rev: reviewed.rev, reason: "correction",
  });
  expect(rollback.status()).toBe(200);
  expect(await askSummary(page)).toEqual(original);
  await Promise.all([editor.close(), admin.close()]);
});

test("GĐ5 · hết quyền hoặc mất DB ở lần đọc đầu và khi kiểm lại đều loại câu trả lời", async ({
  page,
}) => {
  const arm = async (mode: "reset" | "expired" | "unavailable" | "visibility-offline", read?: number) => {
    const res = await page.request.post(
      "http://127.0.0.1:3258/rest/v1/rpc/editorial_action",
      { data: { cmd: { action: "fixture", key: process.env.EDITORIAL_TEST_PASSWORD, mode, read } } },
    );
    expect(res.status()).toBe(200);
  };
  const original = await askSummary(page);
  expect(original.kind).toBe("answer");
  await arm("visibility-offline", 1);
  const response = await page.goto(original.citation.href);
  expect(response?.status()).toBe(503);
  expect(response?.headers()["cache-control"]).toContain("no-store");
  await expect(page.getByRole("heading", { name: /chưa tải được danh mục/ })).toBeVisible();
  await expect(page.locator("video")).toHaveCount(0);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Thử lại" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("video")).toBeVisible();
  await page.goto("about:blank");
  await arm("unavailable", 1);
  await page.goto("/kham-pha");
  const fallback = page.getByRole("alert").filter({ hasText: "Tạm thời chưa tải được nội dung" });
  await expect(fallback.getByRole("link", { name: "Trở về trang chủ" })).toHaveAttribute("href", "/");
  await fallback.getByRole("button", { name: "Thử lại" }).click();
  await expect(page.locator(".cover").filter({ hasText: "After Zero" })).toBeVisible();
  await page.goto("about:blank");
  for (const read of [1, 2]) {
    try {
      await arm("expired", read);
      const expired = await askSummary(page);
      expect(expired.kind).toBe("unknown");
      expect(expired.text).not.toContain(original.text);
      expect((await page.request.get(original.citation.href)).status()).toBe(404);
    } finally {
      await arm("reset");
    }
    await arm("unavailable", read);
    const offline = await askSummary(page, { status: 503 });
    expect(JSON.stringify(offline)).not.toContain(original.text);
    expect(await askSummary(page)).toEqual(original);
  }
});
