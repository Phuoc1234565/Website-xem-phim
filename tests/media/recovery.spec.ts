import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import ffmpeg from "@ffmpeg-installer/ffmpeg";
import { expect, test, type Page } from "@playwright/test";
import type { Source } from "../../src/features/catalog/types";
import { duration, playAndSeek } from "../video";

// Only this browser context sees the additional source. Keep the public
// burned-in MP4 as a separate option, never pair it with a WebVTT track.
async function openFixture(page: Page, source: Source) {
  await page.route("**/xem/after-zero/1/1**", async route => {
    const response = await route.fetch();
    const body = (await response.text()).replace(
      '"sources":[',
      '"sources":[' + JSON.stringify(source) + ",",
    );
    await route.fulfill({ response, body });
  });
  await page.goto("/anime/after-zero");
  await page.getByRole("link", { name: "Xem tập 1", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "Nguồn phát" })).toHaveValue("0");
}

const pattern: Source = {
  id: "gd6-pattern",
  label: "Bảng màu thử nghiệm",
  kind: "mp4",
  rights: "project",
  url: "/media/gd6-pattern.mp4",
  captions: { kind: "webvtt", language: "vi", label: "Tiếng Việt", url: "/media/gd6-test.vtt" },
};

test("thiếu WebVTT vẫn phát được, tải lại riêng phụ đề và giữ vị trí", async ({ page }, info) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const path = info.outputPath("pattern.mp4");
  execFileSync(ffmpeg.path, [
    "-loglevel", "error", "-f", "lavfi", "-i", "testsrc2=size=320x180:rate=12",
    "-t", "6", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart", path,
  ], { windowsHide: true });
  // Edge needs a seekable response before it can activate a cue at 00:02.
  const data = await readFile(path);
  await page.route("**/media/gd6-pattern.mp4", route => {
    const range = /^bytes=(\d+)-(\d*)$/.exec(route.request().headers().range ?? "");
    const start = Number(range?.[1] ?? 0);
    const end = Math.min(Number(range?.[2] || data.length - 1), data.length - 1);
    if (start > end) return route.fulfill({
      status: 416, headers: { "Content-Range": "bytes */" + data.length },
    });
    return route.fulfill({
      status: range ? 206 : 200,
      headers: {
        "Accept-Ranges": "bytes",
        ...(range ? { "Content-Range": `bytes ${start}-${end}/${data.length}` } : {}),
      },
      contentType: "video/mp4",
      body: data.subarray(start, end + 1),
    });
  });
  let available = false;
  await page.route("**/media/gd6-test.vtt", route => route.fulfill({
    status: available ? 200 : 404,
    contentType: "text/vtt; charset=utf-8",
    body: available ? "WEBVTT\n\n00:00:00.100 --> 00:00:05.000\nPhụ đề kiểm tra\n" : "",
  }));
  await openFixture(page, pattern);
  const warning = page.getByRole("alert").filter({ hasText: "Không tải được phụ đề" });
  await expect(warning).toBeVisible();
  await expect(page.locator("video")).toHaveAccessibleName("After Zero · Tập 1");
  await expect(page.locator("track[default][srclang=vi]")).toHaveCount(1);
  await playAndSeek(page, 2);
  await expect.poll(() => page.locator("video").evaluate((v: HTMLVideoElement) => v.currentTime))
    .toBeCloseTo(2, 1);
  await page.screenshot({ path: info.outputPath("missing-vtt-360.png") });
  available = true;
  await warning.getByRole("button", { name: "Tải lại phụ đề" }).press("Enter");
  await expect(warning).toHaveCount(0);
  const video = page.locator("video");
  await expect(video).toBeFocused();
  await expect.poll(() => video.evaluate(el => {
    const v = el as HTMLVideoElement;
    const track = v.textTracks[0];
    return [v.textTracks.length, track?.mode, (track?.activeCues?.[0] as VTTCue)?.text];
  })).toEqual([1, "showing", "Phụ đề kiểm tra"]);
  expect(await video.evaluate(v => (v as HTMLVideoElement).currentTime)).toBeCloseTo(2, 1);
  expect(await video.evaluate(v => (v as HTMLVideoElement).paused)).toBe(true);
});

test("nguồn không giải mã được có hướng dẫn đổi sang bản phát hợp lệ", async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/media/gd6-pattern.mp4", route => route.fulfill({
    contentType: "video/mp4",
    body: "fixture: unsupported media",
  }));
  await openFixture(page, { ...pattern, captions: { kind: "none" } });
  const alert = page.getByRole("alert").filter({ hasText: "Không tải được video" });
  await expect(alert).toContainText("chọn nguồn phát khác");
  await page.screenshot({ path: info.outputPath("unsupported-390.png") });
  await page.getByRole("combobox", { name: "Nguồn phát" }).selectOption("1");
  await expect(alert).toHaveCount(0);
  await expect(page.locator("track")).toHaveCount(0);
  await expect(page.getByText(/Vietsub có sẵn trong video/)).toBeVisible();
  await playAndSeek(page, 7);
});

test("lỗi 404 và thử lại bằng bàn phím trả focus về video", async ({ page }) => {
  const url = "**/media/after-zero-1.mp4";
  await page.route(url, route => route.fulfill({ status: 404 }));
  await page.goto("/xem/after-zero/1/1");
  const retry = page.getByRole("button", { name: "Thử lại", exact: true });
  await expect(retry).toBeVisible();
  await page.unroute(url);
  await retry.press("Enter");
  await duration(page);
  const video = page.locator("video");
  await expect(video).toBeFocused();
  await expect(video).toHaveCSS("outline-style", "solid");
  await expect(page.getByRole("checkbox", { name: "Tự chuyển tập" })).toBeEnabled();
  await expect(page.getByRole("button", { name: "Xem lại từ đầu" })).toBeEnabled();
});
