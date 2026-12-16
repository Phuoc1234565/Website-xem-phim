import Link from "next/link";
import { Title, playable, subtitleLabel, watchPath } from "@/features/catalog/catalog";

export function Episodes({ title, season, active }: { title: Title; season: number; active?: number }) {
  const current = title.seasons.find(s => s.number === season);
  if (!current) return null;
  return (
    <section className="episode-panel" id="danh-sach-tap">
      <div className="section-head"><h2>Danh sách tập</h2></div>
      <nav className="season-links" aria-label="Chọn mùa">
        {title.seasons.map(s => <Link key={s.number}
          aria-current={season === s.number ? "true" : undefined}
          href={"/anime/" + title.slug + "?mua=" + s.number + "#danh-sach-tap"}>
          Mùa {s.number}{s.name && " · " + s.name}
        </Link>)}
      </nav>
      <div className="episode-list">
        {current.episodes.map(e => {
          const enabled = playable(e);
          const content = <>
            <span className="still" style={{ backgroundImage: "url(" + title.art + ")" }} />
            <span>
              <strong>Tập {e.number} · {e.name}</strong>
              <small>{enabled ? subtitleLabel(e.sources[0]) + " · " + e.language :
                e.status === "scheduled" ? "Chưa phát" : "Chưa có nguồn"}</small>
            </span>
          </>;
          return enabled ? <Link className="episode" id={"tap-" + e.number} key={e.number}
            href={watchPath(title.slug,e.number,season)}
            aria-current={active === e.number ? "page" : undefined}>{content}</Link>
            : <div className="episode" key={e.number} id={"tap-" + e.number} aria-disabled="true">{content}</div>;
        })}
      </div>
    </section>
  );
}
