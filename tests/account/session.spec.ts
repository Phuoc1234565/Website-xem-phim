import { test, expect, Page } from "@playwright/test";
import { playAndSeek, resumed } from "../video";
const watch = "/xem/after-zero/1/1",
  password = "Only-fixture-1234";
async function login(page: Page, email: string, next = watch, pw = password) {
  await page.goto("/tai-khoan?next=" + encodeURIComponent(next));
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(pw);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(next + "$"));
}
async function signup(page: Page, email: string, pkce = false) {
  await page.goto("/tai-khoan?mode=signup");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await page.getByLabel("Nhập lại mật khẩu").fill("sai");
  await page.getByRole("button", { name: "Đăng ký", exact: true }).click();
  await expect(page.getByText("Hai mật khẩu chưa khớp.")).toBeVisible();
  await page.getByLabel("Nhập lại mật khẩu").fill(password);
  await page.getByRole("button", { name: "Đăng ký", exact: true }).click();
  await expect(page.getByText(/Đã tiếp nhận đăng ký/)).toBeVisible();
  await page.goto(
    "/auth/callback?" +
      (pkce ? "code=" : "type=signup&token_hash=") +
      encodeURIComponent("test-signup-" + email) +
      "&next=" +
      encodeURIComponent("/tai-khoan/ho-so"),
  );
  await expect(page).toHaveURL("http://127.0.0.1:3257/tai-khoan/ho-so");
  await expect(page.getByText(email, { exact: true })).toBeVisible();
}
test("hai thiết bị, nhập khách tự chọn, offline, tua lùi và đổi tài khoản", async ({
  page,
  browser,
}) => {
  // This context simulates API transport failure. Dedicated PWA tests run with workers enabled.
  const other = await browser.newContext({
    baseURL: "http://127.0.0.1:3257",
    serviceWorkers: "block",
  });
  const second = await other.newPage();
  const a = "a@example.test",
    b = "b@example.test";
  try {
    await page.goto("/anime/after-zero");
    await page.getByRole("button", { name: "Thêm vào tủ phim" }).click();
    await page.goto(watch);
    await playAndSeek(page, 38);
    await signup(page, a, true);
    await expect(page.getByText(/1 phim đã lưu và 1 mốc xem/)).toBeVisible();
    await page.goto("/tu-phim");
    await expect(page.getByText("Tủ phim còn trống")).toBeVisible();
    await page.goto("/tai-khoan/ho-so");
    for (let i = 0; i < 2; i++)
      await page.getByRole("button", { name: "Nhập dữ liệu khách" }).click();
    await expect(page.getByText("Đã đồng bộ", { exact: true })).toBeVisible();
    await login(second, a);
    await resumed(second, 38);
    await second.goto("/tu-phim");
    await expect(second.locator(".saved")).toHaveCount(1);
    await second.goto(watch);
    // Let the initial authenticated snapshot settle before simulating a failed write.
    await resumed(second, 38);
    await second.route("**/api/thu-vien", (r) =>
      r.request().method() === "POST" ? r.abort() : r.fallback(),
    );
    const failedWrite = second.waitForEvent("requestfailed", {
      predicate: (r) => r.url().endsWith("/api/thu-vien") && r.method() === "POST",
      timeout: 15000,
    });
    await playAndSeek(second, 7);
    await failedWrite;
    await expect(second.locator(".sync-notice")).toBeVisible();
    await second.unroute("**/api/thu-vien");
    await second.getByRole("button", { name: "Thử lại", exact: true }).click();
    await expect(second.locator(".sync-notice")).toHaveCount(0);
    await page.goto(watch);
    await resumed(page, 7);
    await second.goto("/tu-phim");
    await second.getByRole("button", { name: "Xóa khỏi tủ phim" }).click();
    await second.goto("/tai-khoan/ho-so");
    await expect(second.getByText("Đã đồng bộ", { exact: true })).toBeVisible();
    await page.goto("/tu-phim");
    await expect(page.getByText("Tủ phim còn trống")).toBeVisible();
    await page.goto("/tai-khoan/ho-so");
    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await expect(page.getByRole("button", { name: "Đăng nhập" })).toBeVisible();
    await page.reload();
    await page.goto(watch);
    await resumed(page, 38);
    await signup(page, b);
    await page.goto("/tu-phim");
    await expect(page.getByText("Tủ phim còn trống")).toBeVisible();
    await page.goto(watch);
    await resumed(page, 0);
  } finally {
    await other.close();
  }
});
test("callback lỗi, quên và đổi mật khẩu theo hợp đồng", async ({ page }) => {
  const email = "reset@example.test";
  await page.goto("/auth/callback?type=recovery&token_hash=expired");
  await expect(page.getByText(/Liên kết xác minh không hợp lệ/)).toBeVisible();
  await signup(page, email);
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await page.getByText("Quên mật khẩu?").click();
  await expect(
    page.getByRole("heading", { name: "Quên mật khẩu", exact: true }),
  ).toBeVisible();
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Gửi liên kết đặt lại" }).click();
  await expect(page.getByText(/Đã tiếp nhận yêu cầu đặt lại/)).toBeVisible();
  await page.goto(
    "/auth/callback?type=recovery&token_hash=" +
      encodeURIComponent("test-recovery-" + email),
  );
  await page.getByLabel("Mật khẩu", { exact: true }).fill("New-fixture-456");
  await page.getByLabel("Nhập lại mật khẩu").fill("New-fixture-456");
  await page.getByRole("button", { name: "Đổi mật khẩu" }).click();
  await expect(page.getByText(email, { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page.getByRole("button", { name: "Đăng nhập", exact: true })).toBeVisible();
  await login(page, email, watch, "New-fixture-456");
});

test("GĐ5 · chỉ gợi ý mốc của phiên hiện tại, đăng xuất ở tab khác xóa câu trả lời", async ({
  page,
}) => {
  const detail = "/anime/after-zero";
  // Leave a different episode in guest storage on this shared device.
  await page.goto("/xem/after-zero/1/2");
  await playAndSeek(page, 20);
  await signup(page, "first-ask@example.test");
  await page.goto(watch);
  const synced = page.waitForResponse((response) =>
    response.url().endsWith("/api/thu-vien") &&
    response.request().method() === "POST" &&
    response.request().postDataJSON().positionSeconds === 17,
  );
  await playAndSeek(page, 17);
  expect((await synced).ok()).toBe(true);

  // A fresh tab must load the account's partial progress via the GĐ2 API.
  const reader = await page.context().newPage();
  await reader.goto(detail);
  const panel = reader.getByRole("region", { name: /Hỏi về phim/ });
  const change = panel.getByRole("button", { name: "Đổi mốc" });
  const milestone = panel.getByRole("combobox", { name: /Bạn đã xem hết/ });
  const citation = panel.getByRole("link", { name: /Mùa 1, Tập 1/ });
  await expect(panel).toContainText("Chưa xem");
  await change.click();
  await expect(panel.getByText("Lần xem gần nhất · Mùa 1, Tập 1", { exact: true })).toBeVisible();
  await expect(panel).not.toContainText("Lần xem gần nhất · Mùa 1, Tập 2");
  await expect(milestone).toHaveValue("");
  await milestone.selectOption("1/1");
  await panel.getByRole("button", { name: "Xác nhận mốc" }).click();
  await panel.getByRole("textbox", { name: "Câu hỏi của bạn" }).fill("Tóm tắt tập 1");
  const sent = reader.waitForRequest("**/api/ai/hoi-phim");
  await panel.getByRole("button", { name: "Gửi câu hỏi" }).click();
  expect((await sent).postDataJSON()).toEqual({
    slug: "after-zero",
    through: { season: 1, episode: 1 },
    question: "Tóm tắt tập 1",
  });
  await expect(citation).toHaveAttribute("href", watch);

  await page.goto("/tai-khoan/ho-so");
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page.getByRole("button", { name: "Đăng nhập" })).toBeVisible();
  await expect(citation).toHaveCount(0);
  await expect(panel).toContainText("Chưa xem");
  await reader.close();

  await signup(page, "second-ask@example.test");
  await page.goto(detail);
  const other = page.getByRole("region", { name: /Hỏi về phim/ });
  await expect(other).toContainText("Chưa xem");
  await other.getByRole("button", { name: "Đổi mốc" }).click();
  await expect(other.getByRole("combobox")).toHaveValue("");
  await expect(other).not.toContainText("Lần xem gần nhất");
  await expect(other.getByRole("link", { name: /Mùa 1, Tập 1/ })).toHaveCount(0);
});
