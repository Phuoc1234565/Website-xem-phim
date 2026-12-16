import { expect, test } from "@playwright/test";
import { duration } from "../video";

for (const width of [1280, 390, 360]) test("mở trực tiếp, tải lại và phát bằng bàn phím ở " + width, async ({ page, browser }) => {
  await page.setViewportSize({ width, height: 844 });
  const failures: string[] = [];
  const media = new Set<number>();
  page.on("pageerror", error => failures.push(error.message));
  page.on("console", message => {
    if (message.type() === "error") failures.push(message.location().url.split("?")[0] + " " + message.text());
  });
  page.on("response", response => {
    const path = new URL(response.url()).pathname;
    if (response.status() >= 400) failures.push(response.status() + " " + path);
    if (path === "/media/after-zero-1.mp4") media.add(response.status());
  });
  page.on("requestfailed", request => {
    // When navigating, browsers cancel prefetches and the previous video stream.
    const reason = request.failure()?.errorText ?? "";
    if (!reason.includes("ERR_ABORTED")) failures.push(reason + " " + new URL(request.url()).pathname);
  });
  const paths = [
    "/", "/kham-pha?q=ngay+so+0", "/lich-phat", "/tu-phim", "/tai-khoan",
    "/quan-tri", "/anime/after-zero?mua=1", "/xem/after-zero/1/1",
  ];
  for (const path of paths) {
    expect((await page.goto(path))?.status(), path).toBe(200);
    expect((await page.reload())?.status(), path).toBe(200);
    await expect(page.getByRole("main")).toBeVisible();
    if (path === "/lich-phat") await expect(page.getByText("GIỜ VIỆT NAM · UTC+7")).toBeVisible();
  }
  await duration(page);
  await expect(page).toHaveTitle(/After Zero · Mùa 1 · Tập 1/);
  const video = page.locator("video");
  await video.evaluate((el: HTMLVideoElement) => { el.muted = true; });
  await video.focus();
  await page.keyboard.press("Space");
  const position = () => video.evaluate((el: HTMLVideoElement) => el.currentTime);
  await expect.poll(position).toBeGreaterThan(0.2);
  await page.keyboard.press("Space");
  await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.paused)).toBe(true);
  // Native media controls pick their own seek step. Verify both directions
  // while paused instead of assuming a five-second step on every browser.
  const pausedAt = await position();
  await page.keyboard.press("ArrowRight");
  await expect.poll(position).toBeGreaterThan(pausedAt + 0.5);
  const forward = await position();
  await page.keyboard.press("ArrowLeft");
  await expect.poll(position).toBeLessThan(forward - 0.5);
  await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.paused && !el.seeking)).toBe(true);
  expect([...media]).toContain(206);
  await test.info().attach("production", {
    body: JSON.stringify({ browser: browser.version(), width, paths, pausedAt, forward, media: [...media], failures }, null, 2),
    contentType: "application/json",
  });
  expect(failures).toEqual([]);
});
