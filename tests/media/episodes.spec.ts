import { test, expect } from "@playwright/test";
import { duration, playAndSeek, resumed } from "../video";
test("hai tập After Zero trọn vẹn phát và khôi phục độc lập", async ({ page }) => {
  await page.goto("/xem/after-zero/1/1");
  for (const [ep, seconds] of [[1, 126], [2, 117]]) {
    await expect(page.locator("video")).toHaveAttribute("src", "/media/after-zero-" + ep + ".mp4");
    expect(await duration(page)).toBeCloseTo(seconds, 1);
    await playAndSeek(page, ep * 11);
    await page.reload();
    await resumed(page, ep * 11);
    if (ep === 1) await page.getByText("Tập sau →").click();
  }
  await page.getByText("← Tập trước").click();
  await expect(page.locator("video")).toHaveAttribute("src", "/media/after-zero-1.mp4");
  await resumed(page, 11);
});

test("Range cho hai tập MP4 công khai", async ({ request }) => {
  for (const id of ["after-zero-1", "after-zero-2"]) {
    const res = await request.get("/media/" + id + ".mp4", { headers: { Range: "bytes=20-99" } });
    expect(res.status()).toBe(206);
    expect(res.headers()["content-range"]).toMatch(/^bytes 20-99\/\d+$/);
    expect((await res.body()).length).toBe(80);
  }
});
