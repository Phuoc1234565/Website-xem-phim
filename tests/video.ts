import { expect, Page } from "@playwright/test";
export async function duration(page: Page) {
  const video = page.locator("video");
  // Account sync and the initial seek finish before the player enables controls.
  await expect(page.locator("video[controls]")).toBeVisible({ timeout: 20000 });
  await expect
    .poll(() => video.evaluate((v) => (v as HTMLVideoElement).duration))
    .toBeGreaterThan(0);
  return video.evaluate((v) => (v as HTMLVideoElement).duration);
}
export async function playAndSeek(page: Page, seconds: number) {
  const video = page.locator("video");
  await duration(page);
  await video.evaluate(async (el) => {
    const v = el as HTMLVideoElement;
    v.muted = true;
    await v.play();
  });
  await expect
    .poll(() => video.evaluate((el) => (el as HTMLVideoElement).currentTime))
    .toBeGreaterThan(0.2);
  await video.evaluate((el, s) => {
    const v = el as HTMLVideoElement;
    v.pause();
    v.currentTime = s;
  }, seconds);
  await expect
    .poll(() =>
      video.evaluate((el) => {
        const v = el as HTMLVideoElement;
        return !v.seeking && v.readyState >= 2;
      }),
    )
    .toBe(true);
}
export async function resumed(page: Page, seconds: number) {
  await duration(page);
  await expect
    .poll(() =>
      page
        .locator("video")
        .evaluate(
          (el, s) => Math.abs((el as HTMLVideoElement).currentTime - s),
          seconds,
        ),
    )
    .toBeLessThanOrEqual(2);
}
