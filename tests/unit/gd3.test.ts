import { expect, it, vi } from "vitest";
import { available, featured, getTitles, publicTitles, type Source, titles, watchPath } from "../../src/features/catalog/catalog";
import { validSource, validateCatalog } from "../../src/features/catalog/validation";
import { schedule } from "../../src/features/catalog/schedule";
import { adapter, attach } from "../../src/features/player/source-adapter";

const ep = featured.seasons[0].episodes[0];
const source = ep.sources[0];
const hls: Source = { ...source, kind: "hls", url: "/media/test/index.m3u8" };

it("lọc tổ hợp với tình trạng, có và không dấu", () => {
  for (const q of ["Cửu Thiên Môn", "cuu thien mon"]) {
    const f = { q, genre: "Tu tiên", season: "Đông", year: "2026" };
    expect(getTitles({ ...f, status: "Chưa phát hành" })).toEqual([titles[2]]);
    expect(getTitles({ ...f, status: "Đã phát hành" })).toEqual([]);
  }
});
it("chặn trùng slug, mùa, tập, ID và dữ liệu phát sai", () => {
  expect(() => validateCatalog(titles)).not.toThrow();
  expect(() => validateCatalog([...titles, featured])).toThrow();
  const season = featured.seasons[0];
  expect(() => validateCatalog([{ ...featured, seasons: [season,season] }])).toThrow();
  for (const episodes of [[ep,ep], [ep, { ...ep, number: 9 }], [{ ...ep, sources: [] }],
    [{ ...ep, scheduledAt: "2026-02-30T00:00Z" }], [{ ...ep, scheduledAt: "2026-01-01T12:30" }]]) {
    expect(() => validateCatalog([{ ...featured, seasons: [{ number: 1, episodes }] }])).toThrow();
  }
});
it("nháp bị ẩn, lịch không cấp quyền phát, khóa mùa độc lập", () => {
  const [title] = publicTitles([{ ...featured, seasons: [{ number: 2, episodes: [
    { ...ep, number: 3, status: "draft" }, { ...ep, number: 2, status: "scheduled" }, ep,
  ] }] }]);
  expect(title.seasons[0].episodes.map(e => e.number)).toEqual([1,2]);
  expect(title.seasons[0].episodes[1].sources).toEqual([]);
  expect(available(title).map(e => watchPath(title.slug,e.number,e.season))).toEqual(["/xem/after-zero/2/1"]);
});
it("tách lịch qua nửa đêm Việt Nam, không suy ra giờ phát", () => {
  expect(schedule(titles).confirmed).toBe(false);
  const result = schedule([{ ...featured, seasons: [{ number: 1, episodes: [
    { ...ep, scheduledAt: "2026-04-30T16:59:00Z" },
    { ...ep, status: "scheduled", scheduledAt: "2026-04-30T17:00:00Z" },
    { ...ep, status: "draft" }, { ...ep, status: "scheduled" }, ep,
  ] }] }]);
  expect(result.confirmed).toBe(true);
  expect(result.groups.map(([day, rows]) => [day, rows?.map(r => r.time)])).toEqual([
    ["2026-04-30", ["23:59"]], ["2026-05-01", ["00:00"]], ["", [""]],
  ]);
});
it("kiểm tra quyền, phụ đề và giới hạn URL từng adapter", () => {
  for (const url of ["", "//example.org/a.mp4", "/media/../a.mp4", "javascript:alert(1)", "https://www.youtube.com.evil/watch?v=abcdefghijk"])
    expect(validSource({ ...source, url })).toBe(false);
  expect(validSource({ ...source, label: "" })).toBe(false);
  expect(validSource({ ...source, rights: undefined } as unknown as Source)).toBe(false);
  expect(validSource({ ...source, captions: { ...source.captions, url: "/media/a.vtt" } } as Source)).toBe(false);
  expect(validSource({ ...source, captions: { kind: "webvtt", language: "vi", label: "Việt", url: "/media/a.vtt" } })).toBe(true);
  expect(adapter(source,false)).toBe("native");
  expect(adapter(hls,true)).toBe("native");
  expect(adapter(hls,false)).toBe("hls.js");
  expect(adapter({ ...source, kind: "external", url: "https://www.youtube.com/watch?v=abcdefghijk" }, false)).toBe("external");
  expect(adapter({ ...source, kind: "embed", url: "https://www.youtube-nocookie.com/embed/abcdefghijk" }, false)).toBe("embed");
});
it("lỗi manifest hoặc segment nghiêm trọng báo lỗi, hủy adapter chặn sự kiện cũ", async () => {
  const destroy = vi.fn(), fail = vi.fn();
  let emit: ((name: string, data: { fatal: boolean }) => void) | undefined;
  vi.doMock("hls.js", () => ({ default: class {
    static isSupported = () => true;
    static Events = { ERROR: "error" };
    on(_: string, listener: typeof emit) { emit = listener; }
    loadSource = vi.fn();
    attachMedia = vi.fn();
    destroy = destroy;
  } }));
  const video = { canPlayType: () => "", load: vi.fn(), removeAttribute: vi.fn() } as unknown as HTMLVideoElement;
  const dispose = attach(video,hls,fail);
  await vi.waitFor(() => expect(emit).toBeDefined());
  emit!("error", { fatal: false });
  expect(fail).not.toHaveBeenCalled();
  emit!("error", { fatal: true });
  dispose();
  emit!("error", { fatal: true });
  expect(fail).toHaveBeenCalledTimes(1);
  expect(destroy).toHaveBeenCalledOnce();
  vi.doUnmock("hls.js");
});
