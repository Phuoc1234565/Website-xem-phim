import { expect, test, type Page, type Route } from "@playwright/test";
import { duration, playAndSeek, resumed } from "../video";

const detail = "/anime/after-zero";
const api = "/api/ai/hoi-phim";
const neutral = "Chưa có đủ thông tin trong phạm vi bạn đã xem.";
const panel = (page: Page) => page.getByRole("region", { name: "Hỏi về phim" });
const input = (page: Page) => panel(page).getByRole("textbox", { name: "Câu hỏi của bạn" });
const send = (page: Page) => panel(page).getByRole("button", { name: "Gửi câu hỏi" });
const result = (page: Page) => panel(page).getByRole("status");
const cite = (page: Page) => panel(page).getByRole("link");

async function scope(page: Page, episode: number | null) {
  const section = panel(page);
  await section.getByRole("button", { name: "Đổi mốc" }).click();
  await expect(result(page)).toBeEmpty();
  await section.getByRole("combobox", { name: /Bạn đã xem hết/ })
    .selectOption(episode ? "1/" + episode : "");
  await section.getByRole("button", { name: "Xác nhận mốc" }).click();
  await expect(section).toContainText(episode ? "Chỉ dùng thông tin đến Mùa 1, Tập " + episode : "Chưa xem");
}

async function lookup(page: Page, question?: string) {
  if (question) await input(page).fill(question);
  const response = page.waitForResponse("**" + api);
  await send(page).click();
  const reply = await response;
  expect(reply.status()).toBe(200);
  expect(reply.headers()["cache-control"]).toContain("no-store");
  return reply;
}

async function capture(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: test.info().outputPath(name + ".png"), fullPage: true, animations: "disabled" });
}

for (const width of [1280, 390, 360]) {
  test.describe("GĐ5 · " + width + " px", () => {
    test.use({ viewport: { width, height: 844 }, hasTouch: width < 500 });

    test("tìm phim, xác nhận từng mốc và mở đúng tập có dẫn nguồn", async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.goto("/kham-pha");
      const query = "mạt thế, giọng Trung, có Vietsub";
      const search = page.getByRole("textbox", { name: "Tên phim hoặc mô tả" });
      await search.fill(query);
      await page.getByRole("button", { name: "Lọc", exact: true }).click();
      await expect(page.getByRole("status")).toHaveText("1 kết quả");
      await expect(search).toHaveValue(query);
      await expect(page.locator(".covers p")).toContainText(/Mạt thế.*Quan Thoại.*Vietsub/);
      await expect(page.locator(".cover")).toHaveCount(1);
      await capture(page, "tim-phim-" + width);

      await page.getByRole("link", { name: /After Zero/ }).click();
      await expect(page).toHaveURL(new RegExp(detail + "$"));
      await page.getByRole("link", { name: "Hỏi về phim" }).click();
      await expect(panel(page)).toContainText("After Zero");
      await expect(panel(page)).toContainText("Chưa xem");
      await expect(panel(page)).toContainText("Tra cứu cục bộ");
      await scope(page, 1);
      await lookup(page, "Ren có dị năng gì?");
      await expect(result(page)).toContainText("trước 10 giây");
      await expect(cite(page)).toHaveAttribute("href", "/xem/after-zero/1/1");
      const mark = panel(page).locator("strong span");
      await expect(mark).toHaveText("Mùa 1, Tập 1");
      expect(await mark.evaluate(el => el.clientHeight <= parseFloat(getComputedStyle(el).lineHeight) + 1)).toBe(true);
      await capture(page, "hoi-phim-" + width);

      await panel(page).getByRole("button", { name: "Tóm tắt tập 2" }).click();
      await expect(input(page)).toHaveValue("Tóm tắt tập 2");
      await expect(input(page)).toBeFocused();
      const refused = await lookup(page);
      expect(await refused.json()).toEqual({ kind: "unknown", text: neutral });
      await expect(result(page)).toHaveText(neutral);
      await expect(cite(page)).toHaveCount(0);
      await scope(page, 2);
      await expect(input(page)).toHaveValue("Tóm tắt tập 2");
      await lookup(page);
      await expect(result(page)).toContainText("phòng điều khiển cũ");
      await expect(cite(page)).toHaveAttribute("href", "/xem/after-zero/1/2");
      await cite(page).click();
      await expect(page).toHaveURL(/\/xem\/after-zero\/1\/2$/);
      await duration(page);
      await expect(page.locator("video")).toHaveAttribute("src", "/media/after-zero-2.mp4");
      expect(errors).toEqual([]);
    });
  });
}

test("Esc hủy mốc chưa xác nhận, chỉ tập đủ bằng chứng mới có câu trả lời", async ({ page }) => {
  await page.goto(detail + "#hoi-phim");
  const change = panel(page).getByRole("button", { name: "Đổi mốc" });
  const question = "Ren đưa Hina đến đâu?";
  const blocked = async (text: string) => {
    const reply = await lookup(page, text);
    expect(await reply.json()).toEqual({ kind: "unknown", text: neutral });
    await expect(result(page)).toHaveText(neutral);
    await expect(cite(page)).toHaveCount(0);
  };
  await blocked(question);
  await scope(page, 1);
  await expect(change).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(panel(page).getByRole("combobox")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(panel(page).getByRole("combobox")).toHaveValue("1/2");
  await page.keyboard.press("Escape");
  await expect(change).toBeFocused();
  await expect(change).toHaveAttribute("aria-expanded", "false");
  await expect(panel(page)).toContainText("Chỉ dùng thông tin đến Mùa 1, Tập 1");
  await blocked(question);
  await scope(page, 2);
  await blocked("Hina sinh vào ngày nào?");
  await lookup(page, question);
  await expect(result(page)).toContainText("phòng điều khiển cũ");
  await expect(cite(page)).toHaveAttribute("href", "/xem/after-zero/1/2");
});

test("không bỏ tiêu chí khi tìm không dấu, bỏ riêng giọng Nhật để thấy kết quả", async ({ page }) => {
  await page.goto("/kham-pha");
  const search = page.getByRole("textbox", { name: "Tên phim hoặc mô tả" });
  await search.fill("phim mat the co quai vat, giong Nhat, co Vietsub");
  await search.press("Enter");
  await expect(page.getByRole("status")).toHaveText("0 kết quả");
  await expect(page.locator(".cover")).toHaveCount(0);
  await page.getByRole("link", { name: "Bỏ điều kiện Tiếng Nhật" }).click();
  await expect(page.getByRole("status")).toHaveText("1 kết quả");
  await expect(page.locator(".covers p")).toContainText(/Quan Thoại.*Vietsub.*Có quái vật/);
  await expect(search).not.toHaveValue(/Nhat/i);
  await expect(page.locator(".cover")).toHaveAttribute("href", detail);
});

test("tiến độ xem dở chỉ gợi ý, chưa xác nhận thì chỉ có giới thiệu chung", async ({ page }) => {
  const watch = "/xem/after-zero/1/2";
  await page.goto(watch);
  await playAndSeek(page, 19);
  await page.goto(detail);
  await panel(page).getByRole("button", { name: "Đổi mốc" }).click();
  await expect(panel(page)).toContainText("Lần xem gần nhất · Mùa 1, Tập 2");
  await expect(panel(page).getByRole("combobox")).toHaveValue("");
  await panel(page).getByRole("button", { name: "Hủy" }).click();
  const refused = await lookup(page, "Tóm tắt tập 2");
  expect(refused.request().postDataJSON().through).toBeNull();
  await expect(result(page)).toHaveText(neutral);
  await lookup(page, "Phim có Vietsub không?");
  await expect(result(page)).toContainText("Vietsub");
  await expect(cite(page)).toHaveCount(0);
  await page.goto(watch);
  await resumed(page, 19);
});

test("hủy truy vấn khi thu hẹp mốc hoặc rời phim, không hiển thị lại kết quả cũ", async ({ page }) => {
  await page.goto(detail);
  await scope(page, 2);
  await lookup(page, "Tóm tắt tập 2");
  await expect(result(page)).toContainText("phòng điều khiển cũ");
  await scope(page, 1);
  await expect(result(page)).toBeEmpty();

  // Hold requests at the HTTP boundary and check cancellation in Chromium.
  async function cancelBy(change: () => Promise<void>) {
    const held = Promise.withResolvers<Route>();
    await page.route("**" + api, route => held.resolve(route), { times: 1 });
    await input(page).fill("Tóm tắt tập 1");
    await send(page).click();
    const route = await held.promise;
    const failed = page.waitForEvent("requestfailed", req => req === route.request());
    await expect(result(page)).toHaveText("Đang tra cứu…");
    await change();
    await route.fulfill({ json: {
      kind: "answer", text: "Kết quả gửi trễ",
      citation: { season: 1, episode: 1, href: "/xem/after-zero/1/1" },
    } });
    expect((await failed).failure()?.errorText).toMatch(/ABORTED/);
    await expect(page.getByText("Kết quả gửi trễ")).toHaveCount(0);
  }

  await cancelBy(() => scope(page, null));
  await expect(result(page)).toBeEmpty();
  await scope(page, 1);
  await cancelBy(async () => {
    await page.getByRole("navigation").getByRole("link", { name: "Khám phá" }).click();
    await page.getByRole("link", { name: /After the Last Bell/ }).click();
    await expect(page).toHaveURL(/\/anime\/after-the-last-bell$/);
  });
  await expect(panel(page)).toHaveCount(0);
  await page.goto(detail);
  await expect(panel(page)).toContainText("Chưa xem");
  await expect(result(page)).toBeEmpty();
});

test("429 có hướng thử lại và giữ câu hỏi, mốc xác nhận cùng chức năng tìm phim", async ({ page }) => {
  await page.goto(detail);
  await scope(page, 1);
  await page.route("**" + api, route => route.fulfill({
    status: 429, headers: { "Retry-After": "5" }, json: { error: "Giới hạn thử nghiệm" },
  }), { times: 1 });
  await input(page).fill("Ren có dị năng gì?");
  await send(page).click();
  await expect(panel(page).getByRole("alert")).toContainText("sau 5 giây");
  await expect(input(page)).toHaveValue("Ren có dị năng gì?");
  await expect(panel(page)).toContainText("Chỉ dùng thông tin đến Mùa 1, Tập 1");
  await panel(page).getByRole("button", { name: "Thử lại" }).click();
  await expect(cite(page)).toHaveAttribute("href", "/xem/after-zero/1/1");
  await expect(panel(page).getByRole("alert")).toHaveCount(0);
  const search = page.getByRole("textbox", { name: "Tìm phim AI" });
  await search.fill("ngay so 0");
  await search.press("Enter");
  await expect(page.locator(".cover")).toHaveAttribute("href", detail);
});
