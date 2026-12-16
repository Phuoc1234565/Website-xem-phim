import Link from "next/link";
import { ArrowRight, Search, X } from "lucide-react";
import { available, Filters, getTitles, Title } from "@/features/catalog/catalog";
import type { searchTitles } from "@/features/catalog/search";
import { FilterPicker } from "./FilterPicker";
import styles from "./Search.module.css";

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

const example = "Mạt thế, giọng Trung, có Vietsub";
export function Catalog({
  filters, titles, search,
  home = false,
}: {
  filters: Filters; titles: Title[];
  search?: ReturnType<typeof searchTitles>;
  home?: boolean;
}) {
  const result = search?.matches ?? getTitles(filters, titles).map(title => ({ title, reasons: [] }));
  return (
    <section className="catalog-section" id="danh-muc">
      <div className="section-head">
        {home && <h2>Tuyển tập phim AI</h2>}
        <form
          aria-label={home ? "Lọc tuyển tập" : "Tìm và lọc phim"}
          action={home ? "/#danh-muc" : "/kham-pha"}
          className={home ? "filters" : "filters " + styles.filters}
          key={JSON.stringify(filters)}
        >
          {!home && (
            <label className={"query " + styles.query}>
              <Search size={18} aria-hidden="true" />
              <input
                name="q"
                aria-label="Tên phim hoặc mô tả"
                defaultValue={filters.q}
                placeholder="Tên phim, thể loại, giọng thoại…"
                maxLength={160}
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
      {!home && (
        <div className={styles.summary}>
          {search ? (
            <>
              <strong role="status">{result.length} kết quả</strong>
              {search.removals.map(({ label, href }, index) => (
                <Link key={index} href={href} aria-label={"Bỏ điều kiện " + label} prefetch={false}>
                  {label} <X size={14} aria-hidden="true" />
                </Link>
              ))}
            </>
          ) : (
            <>
              Thử tìm
              <Link href={{ pathname: "/kham-pha", query: { q: example } }}>
                {example} <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </>
          )}
        </div>
      )}
      {result.length ? (
        <div className="covers">
          {(home ? result.slice(0, 5) : result).map(({ title, reasons }) =>
            reasons.length ? (
              <div key={title.slug} className={styles.hit}>
                <Cover t={title} />
                <p>{reasons.join(" · ")}</p>
              </div>
            ) : <Cover key={title.slug} t={title} />
          )}
        </div>
      ) : (
        <div className="empty">
          <h3>Chưa tìm thấy phim phù hợp</h3>
          {search && <p>{search.tooLong
            ? "Hãy rút gọn câu tìm còn tối đa 160 ký tự."
            : "Chỉ tìm trong phim đã có tập công khai. Hãy thử bỏ bớt điều kiện."}</p>}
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
