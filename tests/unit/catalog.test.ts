import { expect, it } from "vitest";
import { featured, getTitles, getEpisode, getEpisodes, normalize } from "../../src/features/catalog/catalog";
it("tìm bí danh tiếng Việt không dấu", () => expect(getTitles({ q: "ngay so 0" })).toContain(featured));
it("chuẩn hóa đ và Đ", () => expect(normalize("Đồng ĐIỆU")).toBe("dong dieu"));
it("tìm theo thể loại", () => expect(getTitles({ q: "tu tien" })[0]?.slug).toBe("heavens-ninth-gate"));
it("kết hợp lọc", () => expect(getTitles({ q: "ren", genre: "Mạt thế", season: "Đông", year: "2026" })).toEqual([featured]));
it("loại kết quả sai mùa", () => expect(getTitles({ q: "ren", season: "Hạ" })).toEqual([]));
it("hai tập thật và không có tập ảo", () => {
  expect(getEpisode(featured.slug, 1, 2)?.sources[0].kind).toBe("mp4");
  expect(getEpisode(featured.slug, 1, 3)).toBeUndefined();
  expect(getEpisode(featured.slug, 1, 4)).toBeUndefined();
  expect(getEpisodes("after-the-last-bell", 1)).toEqual([]);
  expect(getEpisodes("heavens-ninth-gate", 1)).toEqual([]);
});
