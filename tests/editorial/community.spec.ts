import { expect, test, type Browser, type Page } from "@playwright/test";
import type { CommentPage } from "../../src/features/community/types";
import { duration } from "../video";

const detail = "/anime/after-zero";
const api = "/api/thao-luan";
const spoiler = "Dấu hiệu riêng của tập hai GD7-THU-02";
const visible = "Mình thích <b>góc máy</b> ở phần mở đầu.";
const discussion = (p: Page) => p.getByRole("region", { name: "Thảo luận", exact: true });
const row = (p: Page, body: string) => discussion(p).getByRole("article").filter({ hasText: body });

async function actor(browser: Browser, role: string, width: number) {
  // Use an explicit context: the same account opens a second tab for logout.
  const context = await browser.newContext({ baseURL: "http://127.0.0.1:3257", viewport: { width, height: 844 } });
  const page = await context.newPage();
  const next = role === "admin" ? "/quan-tri" : "/";
  await page.goto("/tai-khoan?next=" + encodeURIComponent(next));
  await page.getByLabel("Email", { exact: true }).fill(role + "@example.test");
  await page.getByLabel("Mật khẩu", { exact: true }).fill(process.env.EDITORIAL_TEST_PASSWORD!);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(new RegExp("3257" + next + "$"));
  return page;
}

async function finish(page: Page, episode: number) {
  await page.goto("/xem/after-zero/1/" + episode);
  await duration(page);
  const sync = page.waitForResponse(response => {
    const request = response.request();
    if (!response.url().endsWith("/api/thu-vien") || request.method() !== "POST") return false;
    const input = request.postDataJSON();
    return input.slug === "after-zero" && input.episode === episode && input.completed === true;
  });
  await page.locator("video").evaluate(async (video: HTMLVideoElement) => {
    video.muted = true;
    video.currentTime = video.duration - 0.6;
    await video.play();
  });
  const result = await sync;
  expect(result.status()).toBe(200);
  expect(await result.json()).toMatchObject({ episode, completed: true });
}

// Capture only the response to a normal page visit, never a forged viewing boundary.
async function open(page: Page, mayRead: boolean) {
  const list = page.waitForResponse(response => response.url().endsWith(api) &&
    response.request().method() === "POST" && response.request().postDataJSON().action === "list");
  const html = new URL(page.url()).pathname === detail
    ? await page.reload() : await page.goto(detail + "#thao-luan");
  expect(html?.status()).toBe(200);
  expect(await html!.text()).not.toContain(spoiler);
  const response = await list;
  expect(response.status()).toBe(200);
  expect(response.request().postDataJSON()).toEqual({ action: "list", slug: "after-zero" });
  expect(response.headers()["cache-control"]).toContain("no-store");
  const raw = await response.text();
  expect(raw).not.toMatch(/@example\.test|access_token|refresh_token|user_id|author|gateway/);
  const data: CommentPage = JSON.parse(raw);
  await expect(discussion(page).getByRole("button", { name: "Làm mới" })).toBeVisible();
  if (mayRead) {
    expect(raw).toContain(spoiler);
    await expect(row(page, spoiler)).toBeVisible();
  } else {
    expect(raw).not.toContain(spoiler);
    await expect(page.getByText(spoiler)).toHaveCount(0);
  }
  return data;
}

async function post(page: Page, text: string, marked = false) {
  const panel = discussion(page);
  await panel.getByLabel("Tập được nhắc đến").selectOption("after-zero/1/" + (marked ? 2 : 1));
  await panel.getByLabel("Phạm vi hiển thị").selectOption(marked ? "spoiler" : "public");
  await panel.getByRole("textbox", { name: "Bình luận của bạn" }).fill(text);
  await panel.getByRole("button", { name: "Đăng bình luận" }).click();
  await expect(panel.getByRole("status")).toContainText("Đã đăng bình luận.");
  await expect(row(page, text)).toBeVisible();
}

async function capture(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await discussion(page).screenshot({ path: test.info().outputPath(name + ".png") });
}

async function setExpiry(page: Page, mode: "expired" | "reset") {
  const res = await page.request.post("http://127.0.0.1:3258/rest/v1/rpc/editorial_action", {
    data: { cmd: { action: "fixture", key: process.env.EDITORIAL_TEST_PASSWORD, mode, read: 1 } },
  });
  expect(res.ok()).toBe(true);
}

test("GĐ7 · tài khoản, khách và quản trị chỉ thấy bình luận được phép", async ({ browser, page }) => {
  const author = await actor(browser, "member", 360);
  const reader = await actor(browser, "other", 390);
  const draft = "Cảm nhận trước khi sửa";
  try {
    await finish(author, 2);
    expect((await open(author, false)).watched).toContain("after-zero/1/2");
    await post(author, draft);
    const edit = row(author, draft).getByRole("button", { name: "Sửa" });
    await edit.press("Enter");
    const dialog = author.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await author.keyboard.press("Escape");
    await expect(edit).toBeFocused();
    await edit.press("Enter");
    await dialog.getByRole("textbox").fill(visible);
    await dialog.getByRole("button", { name: "Lưu thay đổi" }).click();
    await expect(row(author, visible)).toBeVisible();
    await expect(row(author, visible).locator("b")).toHaveCount(0);
    await post(author, spoiler, true);
    await capture(author, "tac-gia-360");

    const guest = await open(page, false);
    expect(guest).toMatchObject({ canPost: false, watched: [] });
    await expect(row(page, visible)).toBeVisible();
    await expect(discussion(page).getByRole("textbox")).toHaveCount(0);
    await expect(discussion(page).getByRole("link", { name: "Đăng nhập để bình luận" })).toBeVisible();
    await capture(page, "khach-1280");

    await finish(reader, 1);
    const first = await open(reader, false);
    expect(first.watched).toEqual(["after-zero/1/1"]);
    expect(first.items.find(item => item.body === visible)?.mine).toBe(false);
    await expect(row(reader, visible).getByRole("button", { name: /Sửa|Xóa/ })).toHaveCount(0);
    await discussion(reader).getByLabel("Tập được nhắc đến").selectOption("after-zero/1/2");
    await expect(discussion(reader).locator('option[value="spoiler"]')).toBeDisabled();
    await capture(reader, "sau-tap-1-390");
    await finish(reader, 2);
    await open(reader, true);
    try {
      await setExpiry(page, "expired");
      const expired = await open(reader, false);
      expect(expired.watched).toEqual(["after-zero/1/1"]);
      await expect(row(reader, visible)).toBeVisible();
    } finally {
      await setExpiry(page, "reset");
    }
    await open(reader, true);
    const report = row(reader, spoiler).getByRole("button", { name: "Báo cáo" });
    await report.click();
    await reader.getByRole("dialog").getByRole("button", { name: "Gửi báo cáo" }).click();
    await expect(discussion(reader).getByRole("status")).toContainText("Đã gửi báo cáo");
    await expect(row(reader, spoiler)).toBeVisible();

    const profile = await reader.context().newPage();
    await profile.goto("/tai-khoan/ho-so");
    await profile.getByRole("button", { name: "Đăng xuất" }).click();
    await expect(profile.getByRole("button", { name: "Đăng nhập", exact: true })).toBeVisible();
    await expect(row(reader, spoiler)).toHaveCount(0);
    await expect(discussion(reader).getByRole("link", { name: "Đăng nhập để bình luận" })).toBeVisible();
    await profile.close();

    const admin = await actor(browser, "admin", 1280);
    try {
      const queue = admin.getByRole("region", { name: "Báo cáo bình luận" });
      const reported = queue.getByRole("article").filter({ hasText: spoiler });
      await expect(reported).toContainText("1 báo cáo");
      await queue.screenshot({ path: test.info().outputPath("bao-cao-1280.png") });
      await reported.getByRole("button", { name: "Ẩn bình luận" }).click();
      await admin.getByRole("dialog").getByRole("button", { name: "Xác nhận ẩn" }).click();
      await expect(queue.getByRole("status")).toContainText("Đã ẩn bình luận.");
      await expect(queue.getByText("Chưa có báo cáo nào cần xử lý.")).toBeVisible();
    } finally {
      await admin.context().close();
    }
    await open(reader, false);
    await open(author, false);
    await row(author, visible).getByRole("button", { name: "Xóa" }).click();
    await author.getByRole("dialog").getByRole("button", { name: "Xác nhận xóa" }).click();
    await expect(discussion(author).getByRole("status")).toContainText("Đã xóa bình luận.");
    const after = await open(page, false);
    expect(after.items.some(item => item.body === visible)).toBe(false);
    await expect(row(page, visible)).toHaveCount(0);
  } finally {
    await Promise.all([author.context().close(), reader.context().close()]);
  }
});

test("GĐ7 · lỗi tải thảo luận và thử lại bằng bàn phím", async ({ page }) => {
  await page.route("**" + api, route => route.abort(), { times: 1 });
  await page.goto(detail + "#thao-luan");
  const panel = discussion(page);
  await expect(panel.getByRole("alert")).toContainText("Không kết nối được");
  await panel.getByRole("button", { name: "Thử lại" }).press("Enter");
  await expect(panel.getByRole("link", { name: "Đăng nhập để bình luận" })).toBeVisible();
  await expect(panel.getByRole("alert")).toHaveCount(0);
});
