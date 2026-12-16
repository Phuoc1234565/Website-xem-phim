import { expect, test, type Locator, type Page } from "@playwright/test";

// Exercise sequential navigation, without moving focus via locator.press() or focus().
async function tabTo(page: Page, target: Locator) {
  await expect(target).toBeVisible();
  for (let i = 0; i < 24; i++) {
    if (await target.evaluate(el => el === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  await expect(target).toBeFocused();
}

test("bàn phím từ trang chủ qua bộ lọc đến trang xem, Esc trả focus", async ({ page }) => {
  const key = (value: string) => page.keyboard.press(value);
  await page.goto("/");
  await tabTo(page, page.getByRole("navigation", { name: "Điều hướng chính" })
    .getByRole("link", { name: "Khám phá" }));
  await key("Enter");
  await expect(page.getByRole("heading", { name: "Khám phá phim AI" })).toBeVisible();

  // A new document starts with the skip link, before the global navigation.
  expect((await page.reload())?.status()).toBe(200);
  await key("Tab");
  const skip = page.getByRole("link", { name: "Đến nội dung" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await key("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  await key("Tab");
  const query = page.getByRole("textbox", { name: "Tên phim hoặc mô tả" });
  await expect(query).toBeFocused();
  await expect(page.locator(".query")).toHaveCSS("outline-style", "solid");
  await page.keyboard.type("ngay so 0");
  await key("Tab");
  const genre = page.locator("summary").first();
  await expect(genre).toBeFocused();
  await expect(genre).toHaveCSS("outline-style", "solid");
  await key("Enter");
  const options = page.getByRole("group", { name: "Thể loại" });
  await expect(options).toBeVisible();
  await key("Tab");
  await expect(options.getByRole("button", { name: "Tất cả" })).toBeFocused();
  await key("Shift+Tab");
  await expect(genre).toBeFocused();
  await key("Tab");
  await key("Escape");
  await expect(options).toBeHidden();
  await expect(genre).toBeFocused();
  await key("Enter");
  await tabTo(page, options.getByRole("button", { name: "Mạt thế" }));
  await key("Enter");
  await expect(genre).toBeFocused();
  await expect(genre).toHaveAccessibleName("Thể loại: Mạt thế");
  await tabTo(page, page.getByRole("button", { name: "Lọc", exact: true }));
  await key("Enter");
  await expect(page.getByRole("status")).toHaveText("1 kết quả");
  await tabTo(page, page.getByRole("link", { name: /After Zero/ }));
  await key("Enter");
  await tabTo(page, page.getByRole("link", { name: "Xem tập 1", exact: true }));
  await key("Enter");
  await expect(page).toHaveURL(/\/xem\/after-zero\/1\/1$/);
  await expect(page.locator("video[controls]")).toBeVisible();
});

test("đường dẫn mất tập trả 404 và có thể quay lại bằng bàn phím", async ({ page }) => {
  expect((await page.goto("/xem/after-zero/1/99"))?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: /Không tìm thấy/ })).toBeVisible();
  await tabTo(page, page.getByRole("link", { name: "Trở về khám phá" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/kham-pha$/);
  await expect(page.locator(".cover")).toHaveCount(3);
});

test("chữ trên nút phát và nhãn tập đạt tỷ lệ tương phản 4,5:1", async ({ page }) => {
  await page.goto("/");
  for (const item of [page.locator(".hero .primary"), page.locator(".cover-badge.available")]) {
    await expect(item).toBeVisible();
    const ratio = await item.evaluate(el => {
      // The foreground and background of these two controls are both opaque sRGB.
      const luminance = (css: string) => {
        if (!css.startsWith("rgb(")) throw new Error("Cần màu nền và màu chữ không trong suốt");
        const [r, g, b] = css.match(/\d+/g)!.map(value => {
          const c = Number(value) / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const style = getComputedStyle(el);
      const a = luminance(style.color), b = luminance(style.backgroundColor);
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    });
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  }
});

for (const width of [360, 390, 1280]) {
  test("chữ gốc 200%, giảm chuyển động và không tràn ở " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const path of ["/", "/kham-pha", "/lich-phat", "/anime/after-zero", "/xem/after-zero/1/1"]) {
      expect((await page.goto(path))?.status(), path).toBe(200);
      const bodySize = () => page.locator("body").evaluate(el => parseFloat(getComputedStyle(el).fontSize));
      const original = await bodySize();
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await page.evaluate(() => document.fonts.ready);
      expect(await bodySize()).toBeCloseTo(original * 2);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width);
      if (path === "/" || path === "/kham-pha") {
        await expect(page.locator(".cover").first()).toHaveCSS("transition-duration", "0s");
        expect(await page.locator(".cover, .start-card").evaluateAll(cards =>
          cards.every(card => card.scrollHeight <= card.clientHeight + 1))).toBe(true);
        for (const summary of await page.locator(".filter-pick summary").all()) {
          await summary.click();
          const panel = page.locator(".filter-pick[open] .filter-options");
          await expect(panel).toBeVisible();
          expect(await panel.evaluate(el => {
            const bounds = el.getBoundingClientRect();
            return bounds.left >= 0 && bounds.right <= innerWidth && el.scrollWidth <= el.clientWidth;
          }), await summary.innerText()).toBe(true);
          await page.keyboard.press("Escape");
          await expect(summary).toBeFocused();
        }
      }
    }
  });
}
