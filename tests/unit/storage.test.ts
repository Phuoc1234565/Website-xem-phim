import { afterEach, expect, it, vi } from "vitest";
import {
  clampPosition,
  parseProgress,
  progressKey,
  readProgress,
  readSaved,
  toggleSaved,
} from "../../src/features/library/storage";
const entry = {
  positionSeconds: 55,
  durationSeconds: 50,
  updatedAt: 100,
  completed: false,
};
afterEach(() => vi.unstubAllGlobals());
it("mỗi tập và mùa có khóa riêng", () =>
  expect(
    new Set([
      progressKey("a", 1, 1),
      progressKey("a", 2, 1),
      progressKey("a", 1, 2),
    ]).size,
  ).toBe(3));
it.each([
  null,
  "{",
  "[]",
  JSON.stringify({ ...entry, completed: "yes" }),
  JSON.stringify({ ...entry, durationSeconds: 0 }),
])("bỏ qua dữ liệu hỏng %s", (raw) => expect(parseProgress(raw)).toBeNull());
it("giới hạn mốc tua", () => {
  expect(parseProgress(JSON.stringify(entry))?.positionSeconds).toBe(50);
  expect(clampPosition(-1, 10)).toBe(0);
  expect(clampPosition(NaN, 10)).toBe(0);
});
it("chịu được localStorage bị chặn", () => {
  vi.stubGlobal("localStorage", {
    getItem() {
      throw Error();
    },
    setItem() {
      throw Error();
    },
  });
  expect(readProgress("a")).toBeNull();
  expect(readSaved()).toEqual([]);
  expect(toggleSaved("a")).toBe(false);
});
