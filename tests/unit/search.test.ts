import { expect, it } from "vitest";
import { featured, titles, type Episode, type Title } from "../../src/features/catalog/catalog";
import { asksForMonster, searchTitles } from "../../src/features/catalog/search";

// Only the existing public metadata is used below. Synthetic titles and
// sources are local fixtures and must never be added to the product catalog.
const episode = featured.seasons[0].episodes[0];
const source = episode.sources[0];
function fixture(episodes: Episode[], changes: Partial<Title> = {}): Title {
  return { ...featured, slug: "fixture", seasons: [{ number: 1, episodes }], ...changes };
}
const search = (q: string) => searchTitles({ q }, titles).matches.map(m => m.title.slug);

it.each([
  "Mạt thế, giọng Trung, có Vietsub",
  "mat the, giong trung, co vietsub",
  "TÌM PHIM HẬU TẬN THẾ tiếng Hoa có phụ đề Việt",
  "Tôi muốn xem phim đã phát, Quan Thoại, Viet sub",
  "AFTER-ZERO",
  "ngay so 0",
  "Ngày Số 0 mùa đông năm 2026",
  "Ren Tsukishiro",
  "mạt thế thức tỉnh dị năng",
  "ren",
])("tìm phim đã phát bằng câu “%s”", q => {
  expect(search(q)).toEqual(["after-zero"]);
});

it.each([
  "giọng Nhật, mạt thế",
  "ngày số 0 không phụ đề",
  "After the Last Bell",
  "Cửu Thiên Môn",
  "chưa phát hành",
  "mạt thế có rồng",
  "giọng Trung và tiếng Nhật",
  "???",
])("không nới điều kiện hoặc đề xuất phim chưa phát cho “%s”", q => {
  expect(search(q)).toEqual([]);
});

it("chỉ ghép chủ đề có trong bản công khai đã đối chiếu", () => {
  const q = "phim mạt thế có quái vật, giọng Trung, có Vietsub";
  expect(asksForMonster(q)).toBe(true);
  expect(asksForMonster("phim quai thu")).toBe(true);
  expect(search(q)).toEqual([]);
  const verified = new Set(["after-zero"]);
  const { matches } = searchTitles({ q }, titles, verified);
  expect(matches.map(m => m.title)).toEqual([featured]);
  expect(matches[0].reasons).toEqual(["Mạt thế", "Quan Thoại", "Vietsub", "Có quái vật"]);
  expect(searchTitles({ q: "mạt thế" }, titles, verified).matches[0].reasons)
    .not.toContain("Có quái vật");
});

it("bỏ một điều kiện, giữ các điều kiện tìm và lọc còn lại", () => {
  const filters = { q: "Mạt thế, giọng Nhật, có Vietsub", year: "2026", season: "Đông" };
  const { matches, removals } = searchTitles(filters, titles);
  expect(matches).toEqual([]);
  const href = removals.find(r => r.label === "Tiếng Nhật")!.href;
  const remaining = Object.fromEntries(new URL(href, "http://localhost").searchParams);
  expect(remaining).toEqual({ q: "Mạt thế, Vietsub", year: "2026", season: "Đông" });
  expect(searchTitles(remaining, titles).matches).toHaveLength(1);
  expect(searchTitles({ ...remaining, season: "Hạ" }, titles).matches).toEqual([]);
});

it("ưu tiên tên chính xác, sau đó đến bí danh và khớp một phần", () => {
  const alias = fixture([episode], { name: "Tên mẫu", aliases: ["After Zero"] });
  const part = fixture([episode], { slug: "part", name: "After Zero extended", aliases: [] });
  const { matches } = searchTitles({ q: "After Zero" }, [part, alias, featured]);
  expect(matches.map(m => m.title)).toEqual([featured, alias, part]);
});

it("không ghép phụ đề từ tập khác hoặc nguồn sai quyền", () => {
  const noSub: Episode = { ...episode, sources: [
    { ...source, captions: { kind: "none" } },
    { ...source, url: "https://example.test/no.mp4" },
  ] };
  const japanese = { ...episode, number: 2, language: "Tiếng Nhật" };
  const data = [fixture([noSub, japanese])];
  expect(searchTitles({ q: "giọng Trung có Vietsub" }, data).matches).toEqual([]);
  expect(searchTitles({ q: "giọng Nhật có Vietsub" }, data).matches).toHaveLength(1);
});

it("bỏ nháp, lịch chưa phát, nguồn thiếu và phim bị gỡ khỏi danh mục", () => {
  const data = [
    fixture([{ ...episode, status: "draft" }]),
    fixture([{ ...episode, status: "scheduled" }]),
    fixture([{ ...episode, sources: [] }]),
  ];
  expect(searchTitles({ q: "After Zero" }, data).matches).toEqual([]);
  expect(searchTitles({ q: "After Zero" }, []).matches).toEqual([]);
});

it("không tìm trên mô tả cốt truyện, không cắt âm thầm câu quá dài", () => {
  expect(search("Khu trú ẩn 07")).toEqual([]);
  const over = searchTitles({ q: "After Zero".padEnd(161) }, titles);
  expect(over.tooLong).toBe(true);
  expect(over.matches).toHaveLength(0);
});
