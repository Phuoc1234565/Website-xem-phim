import Link from "next/link";
import { Title, sourceLabel, watchPath } from "@/features/catalog/catalog";
export function Episodes({ title, active }: { title: Title; active?: number }) {
  return (
    <section className="episode-panel" id="danh-sach-tap">
      <div className="section-head">
        <h2>Danh sách tập</h2>
        <small>Mùa 1</small>
      </div>
      <div className="episode-list">
        {title.episodes.map((e) => (
          <Link
            className="episode"
            key={e.number}
            href={watchPath(title.slug, e.number)}
            aria-current={e.number === active ? "page" : undefined}
          >
            <span
              className="still"
              style={{
                backgroundImage:
                  "url(" +
                  title.art +
                  ")",
              }}
            />
            <span>
              <strong>
                Tập {e.number} · {e.name}
              </strong>
              <small>{sourceLabel(e.source)}</small>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
