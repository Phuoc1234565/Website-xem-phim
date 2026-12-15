import { test, expect } from "@playwright/test";
test("khách mở tài khoản khi thiếu cấu hình rồi tiếp tục dùng tủ cục bộ", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/xem/after-zero/1/1");
  await page.getByRole("link", { name: "Tài khoản", exact: true }).click();
  await expect(page).toHaveURL(/next=%2Fxem%2Fafter-zero/);
  await expect(
    page.getByText(/Đăng nhập và đồng bộ chưa được cấu hình/),
  ).toBeVisible();
  await page.getByText("Mở tủ phim", { exact: true }).click();
  await expect(page.getByText("Tủ phim còn trống")).toBeVisible();
  await page.goto("/tai-khoan/ho-so");
  await expect(page).toHaveURL(/\/tai-khoan$/);
});

test("không cấu hình thì không mở khu quản trị", async ({page,request})=>{
  await page.goto("/quan-tri");
  await expect(page.getByText("Khu quản trị chưa được cấu hình.")).toBeVisible();
  expect((await request.get("/api/quan-tri")).status()).toBe(503);
  expect((await request.get("/api/quan-tri/preview/test-pattern/video.mp4")).status()).toBe(404);
});
