import { test, expect } from "@playwright/test";
import { duration, playAndSeek, resumed } from "../video";
const watch = "/xem/after-zero/1/";
test("tìm, lọc, lưu, phát, tua, reload và chuyển tập", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "After Zero", exact: true })).toBeVisible();
  await expect(page.getByText("Chưa có lịch sử trên thiết bị này")).toBeVisible();
  await page.getByRole("textbox", { name: "Tìm phim AI", exact: true }).fill("ngay so 0");
  await page.getByRole("button", { name: "Tìm kiếm" }).click();
  await page.locator(".filter-pick summary").first().click();
  await page.getByRole("button", { name: "Mạt thế", exact: true }).click();
  await page.getByRole("button", { name: "Lọc", exact: true }).click();
  await page.locator(".cover").click();
  await page.getByRole("button", { name: "Thêm vào tủ phim" }).click();
  await page.getByRole("link", { name: "Xem tập 1", exact: true }).click();
  expect(await duration(page)).toBeCloseTo(126);
  await playAndSeek(page, 38);
  await page.reload();
  await resumed(page, 38);
  await page.getByRole("link", { name: "Trang chủ", exact: true }).click();
  await page.locator(".resume-section .start-card").first().click();
  await resumed(page, 38);
  await page.getByText("Tập sau →").click();
  await expect(page.locator("video")).toHaveAttribute("src", "/media/after-zero-2.mp4");
  await playAndSeek(page, 7);
  await page.getByText("← Tập trước").click();
  await resumed(page, 38);
  await page.getByRole("link", { name: "Tủ phim", exact: true }).click();
  await expect(page).toHaveURL(/\/tu-phim$/);
  await expect(page.locator(".saved")).toHaveCount(1);
  await page.reload();
  await expect(page.locator(".saved")).toHaveCount(1);
  await page.getByRole("button", { name: "Xóa khỏi tủ phim" }).click();
  await expect(page.getByText("Tủ phim còn trống")).toBeVisible();
});
test("có ba bìa thật, bộ chưa phát hành không có nút xem", async ({ page, request }) => {
  await page.goto("/kham-pha?q=zzzz");
  await expect(page.getByText("Chưa tìm thấy phim phù hợp")).toBeVisible();
  await page.getByText("Xóa bộ lọc").first().click();
  await expect(page.locator(".cover")).toHaveCount(3);
  await expect(page.getByText("Sắp ra mắt", {exact:true})).toHaveCount(0);
  for (const slug of ["after-zero","after-the-last-bell","heavens-ninth-gate"]) {
    const img=await request.get("/art/"+slug+".webp");
    expect(img.ok()).toBe(true);
    expect(img.headers()["content-type"]).toContain("image/webp");
    if(slug==="after-zero") continue;
    await page.goto("/anime/"+slug);
    await expect(page.getByText("Sắp ra mắt", {exact:true})).toHaveCount(0);
    await expect(page.getByRole("link",{name:/Xem tập/})).toHaveCount(0);
    await expect(page.locator("video,iframe")).toHaveCount(0);
  }
  expect((await page.goto(watch + "99"))?.status()).toBe(404);
});
test("thử lại khi mất nguồn video", async ({ page }) => {
  await page.route("**/media/after-zero-1.mp4", (r) => r.abort());
  await page.goto(watch + "1");
  await expect(page.getByText("Không tải được video")).toBeVisible();
  await page.unroute("**/media/after-zero-1.mp4");
  await page.getByText("Thử lại").click();
  expect(await duration(page)).toBeCloseTo(126);
});
for(const width of [1280,390,360]) test("bố cục " + width, async ({page}) => {
  await page.setViewportSize({width,height:860});
  const errors:string[]=[];
  page.on("pageerror",(e)=>errors.push(e.message));
  for(const [name,path] of [["ai-trang-chu","/"],["ai-kham-pha","/kham-pha"],["ai-xem",watch+"1"]]) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await page.screenshot({path:test.info().outputPath(name+"-"+width+".png"),fullPage: true,animations:"disabled"});
  }
  expect(errors).toEqual([]);
});
