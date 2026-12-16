import { expect, test, type Page } from "@playwright/test";
import { playAndSeek, resumed } from "../video";

const cache = "phimai-offline-v1";
const offline = "Bạn đang ngoại tuyến";
const watch = "/xem/after-zero/1/1";
const icons = [
  { src: "/icons/phim-192.png", sizes: "192x192", purpose: "any" },
  { src: "/icons/phim-512.png", sizes: "512x512", purpose: "any" },
  { src: "/icons/phim-maskable-512.png", sizes: "512x512", purpose: "maskable" },
];

async function controlled(page: Page) {
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === "activated");
}

async function checkCache(page: Page) {
  const entries = await page.evaluate(async name => {
    const storage = await caches.open(name);
    return (await storage.keys()).map(request => request.url).sort();
  }, cache);
  expect(entries).toEqual(["/offline.html", ...icons.map(icon => icon.src)]
    .map(path => new URL(path, page.url()).href).sort());
}

test("manifest tiếng Việt, biểu tượng thường và maskable đúng kích thước", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/manifest.webmanifest");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#0d1420");
  const response = await request.get("/manifest.webmanifest");
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-type"]).toContain("application/manifest+json");
  expect(await response.json()).toMatchObject({
    id: "/", scope: "/", start_url: "/", lang: "vi", name: "Xem Phim AI Mỗi Ngày",
    theme_color: "#0d1420", background_color: "#0d1420", display: "standalone", icons,
  });
  for (const icon of icons) {
    const image = await request.get(icon.src);
    expect(image.headers()["content-type"]).toContain("image/png");
    const png = await image.body();
    expect(png.toString("ascii", 1, 4)).toBe("PNG");
    expect(png.readUInt32BE(16) + "x" + png.readUInt32BE(20)).toBe(icon.sizes);
  }
  await controlled(page);
  await checkCache(page);
});

test("mất mạng, tải lại, thử lại và xem tiếp mà không lưu trang riêng trong cache", async ({
  page, context,
}, info) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/kham-pha?q=ngay+so+0");
  await controlled(page);
  await page.goto("/tai-khoan?next=%2Ftu-phim&token=fixture-only");
  await page.goto(watch);
  await playAndSeek(page, 21);
  await checkCache(page);
  await context.setOffline(true);
  const heading = page.getByRole("heading", { name: offline });
  await expect(heading).toBeVisible();
  await expect(page.locator("video, form, nav")).toHaveCount(0);
  const fallback = await page.reload();
  expect(fallback?.fromServiceWorker()).toBe(true);
  await expect(heading).toBeVisible();
  await expect(page).toHaveTitle(/Ngoại tuyến/);
  await expect(page.locator("video, form, nav")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await page.screenshot({ path: info.outputPath("offline-360.png") });
  await checkCache(page);
  expect(await page.evaluate(() => caches.keys())).toEqual([cache]);
  await context.setOffline(false);
  await page.getByRole("button", { name: "Thử lại" }).press("Enter");
  await expect(page).toHaveURL(new RegExp(watch + "$"));
  await resumed(page, 21);
  await playAndSeek(page, 35);
  await checkCache(page);
});

test("bản cập nhật chờ xác nhận và chỉ dọn cache cũ của ứng dụng", async ({ page }) => {
  // An alternate local script URL installs a real earlier registration in
  // this isolated browser context. No server files are changed for the test.
  await page.goto("/offline.html");
  await page.evaluate(async () => {
    await navigator.serviceWorker.register("/sw.js?previous", { scope: "/" });
    await navigator.serviceWorker.ready;
  });
  await controlled(page);
  await page.evaluate(async () => {
    await caches.open("phimai-offline-v0");
    await caches.open("unrelated-fixture");
  });
  await page.goto("/");
  const upgrade = page.getByRole("button", { name: "Tải lại để cập nhật" });
  await expect(upgrade).toBeVisible({ timeout: 15000 });
  expect(await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL)).toMatch(/sw\.js\?previous$/);
  expect(await page.evaluate(() => caches.keys())).toContain("phimai-offline-v0");
  await Promise.all([page.waitForEvent("load"), upgrade.click()]);
  await controlled(page);
  await expect(upgrade).toHaveCount(0);
  expect(await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL)).toMatch(/\/sw\.js$/);
  expect(await page.evaluate(async () => (await caches.keys()).sort())).toEqual([cache, "unrelated-fixture"]);
  await checkCache(page);
  await page.reload();
  await expect(page.getByRole("heading", { name: "After Zero", exact: true })).toBeVisible();
  await expect(upgrade).toHaveCount(0);
});
