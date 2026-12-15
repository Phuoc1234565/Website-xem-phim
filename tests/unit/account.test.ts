import { expect, it } from "vitest";
import { formError, safeNext } from "../../src/features/auth/validation";
import {
  Change,
  compare,
  validChange,
  fromRow,
  toRow,
} from "../../src/features/library/changes";
const progress: Change = {
  kind: "progress",
  slug: "after-zero",
  episode: 1,
  season: 1,
  id: "00000000-0000-0000-0000-000000000001",
  updatedAt: 1000,
  positionSeconds: 38,
  durationSeconds: 130,
  completed: false,
};
it.each([
  "https://example.org",
  "//example.org",
  "/\\example.org",
  "/a/..//example.org",
  "javascript:alert(1)",
])("chuyển hướng ngoài bị thay bằng hồ sơ (%s)", (path) =>
  expect(safeNext(path)).toBe("/tai-khoan/ho-so"),
);
it("giữ đường dẫn phim và query", () =>
  expect(safeNext("/xem/after-zero/1/1?q=a#main")).toBe(
    "/xem/after-zero/1/1?q=a#main",
  ));
it("kiểm tra email, độ dài và mật khẩu lặp lại", () => {
  expect(formError("signup", "abc", "12345678", "12345678")).toMatch(/email/);
  expect(formError("signup", "a@example.test", "ab", "ab")).toMatch(/8/);
  expect(formError("reset", "", "12345678", "12")).toMatch(/khớp/);
  expect(formError("signup", "a@example.test", "12345678", "12345678")).toBe(
    "",
  );
});
it("dữ liệu hợp lệ round trip qua định dạng SQL", () =>
  expect(fromRow(toRow(progress, "test"))).toEqual(progress));
it("loại tập không tồn tại và mốc ngoài thời lượng", () => {
  expect(validChange({ ...progress, episode: 99 })).toBe(false);
  expect(validChange({ ...progress, durationSeconds: Infinity })).toBe(false);
  expect(validChange({ ...progress, positionSeconds: 131 })).toBe(false);
});
it("tua lùi mới hơn thắng và UUID phá hòa", () => {
  expect(compare({ ...progress, updatedAt: 1001 }, progress)).toBeGreaterThan(
    0,
  );
  expect(
    compare({ ...progress, id: progress.id.replace(/1$/, "2") }, progress),
  ).toBeGreaterThan(0);
  expect(compare(progress, progress)).toBe(0);
});
