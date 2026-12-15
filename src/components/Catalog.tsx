import Link from "next/link";
import {
  ArrowRight,




  Search,
} from "lucide-react";
import { available, Filters, getTitles, Title } from "@/features/catalog/catalog";
import { FilterPicker } from "./FilterPicker";
export function Cover({ t }: { t: Title }) {
  return (
    <Link
      className="cover"
      href={"/anime/" + t.slug}
      style={{ backgroundImage: "url(" + t.art + ")" }}
    >
      {available(t).length > 0 && <span className="cover-badge available">{available(t).length} tập</span>}
      <span className="cover-copy">
        <strong>{t.name}</strong>
        <small>
          {t.genre} <i>·</i> {t.tagline ?? t.year}
        </small>
      </span>
    </Link>
  );
}
export function Catalog({
  filters, titles,
  home = false,
}: {
  filters: Filters; titles: Title[];
  home?: boolean;
}) {
  const result = getTitles(filters,titles);
  return (
    <section className="catalog-section" id="danh-muc">
      <div className="section-head">
        {home && <h2>Tuyển tập phim AI</h2>}
        <form
          action={home ? "/#danh-muc" : "/kham-pha"}
          className="filters"
          key={JSON.stringify(filters)}
        >
          {!home && (
            <label className="query">
              <Search size={17} />
              <input
                name="q"
                aria-label="Tên phim hoặc tên gốc"
                defaultValue={filters.q}
                placeholder="Tên phim hoặc tên gốc…"
              />
            </label>
          )}
          <FilterPicker name="genre" label="Thể loại" options={[...new Set(titles.map((t) => t.genre))]} initial={filters.genre || ""} />
          <FilterPicker name="season" label="Mùa" options={["Xuân","Hạ","Thu","Đông"]} initial={filters.season || ""} />
          <FilterPicker name="year" label="Năm" options={[...new Set(titles.map((t) => String(t.year)))]} initial={filters.year || ""} />
          {!home && <FilterPicker name="status" label="Tình trạng" options={[...new Set(titles.map(t => t.status))]} initial={filters.status || ""} />}
          <button className="small-btn" type="submit">
            Lọc
          </button>
          {Object.values(filters).some(Boolean) && (
            <Link
              className="reset"
              href={home ? "/?all=1#danh-muc" : "/kham-pha"}
            >
              Xóa bộ lọc
            </Link>
          )}
        </form>
        {home && (
          <Link className="all" href="/kham-pha">
            Xem tất cả <ArrowRight size={18} />
          </Link>
        )}
      </div>
      {result.length ? (
        <div className="covers">
          {(home ? result.slice(0, 5) : result).map((t) => (
            <Cover key={t.slug} t={t} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <h3>Chưa tìm thấy phim phù hợp</h3>
          <Link href={home ? "/?all=1#danh-muc" : "/kham-pha"}>Xóa bộ lọc</Link>
        </div>
      )}
    </section>
  );
}
export async function readFilters(
  params: Promise<Record<string, string | string[] | undefined>>,
) {
  const p = await params;
  const result: Filters = {};
  for (const k of ["q", "genre", "season", "year", "status"] as const)
    if (typeof p[k] === "string") result[k] = p[k];
  return result;
}
