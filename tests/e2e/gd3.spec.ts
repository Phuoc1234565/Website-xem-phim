import { expect, test } from "@playwright/test";
import { duration, playAndSeek, resumed } from "../video";

for (const width of [360,390,1280]) test("lọc, lịch và chọn mùa ở " + width, async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width, height: 844 }, hasTouch: width < 500 });
  await page.goto("/kham-pha?q=ngay+so+0&season=Đông&year=2026");
  await page.locator("summary").last().click();
  await page.getByRole("button",{name:"Đã phát hành",exact:true}).click();
  await page.getByRole("button",{name:"Lọc",exact:true}).click();
  await expect(page).toHaveURL(/status=/);
  await page.reload();
  await expect(page.locator(".cover")).toHaveCount(1);
  await page.getByRole("link",{name:"Lịch phát"}).click();
  await expect(page.getByText(/Chưa có lịch phát mới/)).toBeVisible();
  await expect(page.locator(".airing")).toHaveCount(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator(".airing").nth(1).click();
  await expect(page).toHaveURL(/mua=1#tap-2/);
  await page.locator(".season-links a").click();
  const episode = page.locator("#tap-2");
  if (width < 500) await episode.tap();
  else await episode.press("Enter");
  await expect(page).toHaveURL(/after-zero\/1\/2$/);
  await expect(page.locator("video[controls]")).toBeVisible();
  await expect(page.locator("track")).toHaveCount(0);
  await page.close();
});

test("chỉ tự chuyển khi bật và có sự kiện kết thúc thật", async ({ page }) => {
  await page.goto("/xem/after-zero/1/1");
  const toggle = page.getByRole("checkbox");
  await expect(toggle).not.toBeChecked();
  await playAndSeek(page,(await duration(page))-2);
  const completed = () => page.evaluate(() => JSON.parse(localStorage.getItem("xamn:v1:progress:after-zero/1/1")!).completed);
  expect(await completed()).toBe(false);
  const finish = () => page.locator("video").evaluate(async el => {
    const v = el as HTMLVideoElement;
    v.muted = true;
    v.currentTime = v.duration - 0.5;
    await v.play();
  });
  await finish();
  await expect.poll(completed).toBe(true);
  await expect(page).toHaveURL(/after-zero\/1\/1$/);
  await toggle.check();
  await finish();
  await expect(page).toHaveURL(/after-zero\/1\/2$/);
  await expect(toggle).toBeDisabled();
  await finish();
  await expect(page).toHaveURL(/after-zero\/1\/2$/);
});

test("lỗi tải lại giữ nguyên mốc tua lùi", async ({ page }) => {
  await page.goto("/xem/after-zero/1/1");
  await playAndSeek(page, 44);
  await playAndSeek(page, 13);
  await page.route("**/media/after-zero-1.mp4", route => route.abort());
  await page.reload();
  await expect(page.getByRole("alert").filter({hasText:"Không tải được video"})).toBeVisible();
  await page.unroute("**/media/after-zero-1.mp4");
  await page.getByRole("button",{name:"Thử lại"}).click();
  await resumed(page,13);
});

test("đổi nguồn sang liên kết ngoài không tự ghi mốc", async ({ page }) => {
  // Supply an extra source only in this browser's local navigation response.
  const url = "https://www.youtube.com/watch?v=abcdefghijk";
  await page.route("**/xem/after-zero/1/1**", async route => {
    const response = await route.fetch();
    const data = await response.text();
    const extra = { id: "fixture", label: "Liên kết thử", kind: "external", rights: "licensed",
      url, captions: { kind: "none" } };
    const body = data.replace('"sources":[', '"sources":[' + JSON.stringify(extra) + ',');
    await route.fulfill({ response, body });
  });
  await page.goto("/anime/after-zero");
  await page.getByRole("link",{name:"Xem tập 1",exact:true}).click();
  await expect(page.getByRole("link",{name:/Xem ở nguồn chính thức/})).toHaveAttribute("href",url);
  await expect(page.locator("video,iframe")).toHaveCount(0);
  const key = "xamn:v1:progress:after-zero/1/1";
  expect(await page.evaluate(k => localStorage.getItem(k),key)).toBeNull();
  await page.locator("select").selectOption("1");
  await playAndSeek(page,17);
  await page.locator("select").selectOption("0");
  await expect(page.locator("video")).toHaveCount(0);
  expect(await page.evaluate(k => JSON.parse(localStorage.getItem(k)!).positionSeconds,key)).toBeCloseTo(17);
});
