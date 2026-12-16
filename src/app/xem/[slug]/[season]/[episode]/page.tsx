import { published } from "@/features/catalog/public";
import Link from "next/link";
import { notFound } from "next/navigation";
import { available, watchPath } from "@/features/catalog/catalog";
import { progressKey } from "@/features/library/storage";
import { Player } from "@/features/player/NativePlayer";
import { Episodes } from "@/components/Episodes";

type WatchProps = { params: Promise<{ slug: string; season: string; episode: string }> };

async function resolveEpisode({ params }: WatchProps) {
  const { slug, season, episode } = await params;
  const film = (await published()).find(row => row.slug === slug);
  const released = film && available(film).find(row =>
    String(row.season) === season && String(row.number) === episode);
  if (!film || !released) notFound();
  return { film, released };
}

export async function generateMetadata(props: WatchProps) {
  const { film, released } = await resolveEpisode(props);
  return { title: film.name + " · Mùa " + released.season + " · Tập " + released.number };
}

export default async function Watch(props: WatchProps) {
  const { film: t, released: e } = await resolveEpisode(props);
  const { slug } = t;
  const n = e.season;
  const key = progressKey(slug, n, e.number);
  const list = available(t);
  const i = list.findIndex(row => row.season === n && row.number === e.number);
  const paths = list.map(row => watchPath(slug, row.number, row.season));
  const before = paths[i - 1], after = paths[i + 1];
  return (
    <div className="wrap inner watch">
      <Link className="back" href={"/anime/" + slug + "?mua=" + n}>← {t.name}</Link>
      <div className="watch-grid">
        <div>
          <div className="tags"><span>Mùa {n}</span><span>{e.language}</span></div>
          <h1>Tập {e.number} · {e.name}</h1>
          <Player key={key} storageKey={key} sources={e.sources} language={e.language}
            poster={t.art} label={t.name + " · Tập " + e.number} next={after} />
          <div className="episode-nav">
            {before && <Link className="button secondary" href={before}>← Tập trước</Link>}
            {after && <Link className="button secondary" href={after}>Tập sau →</Link>}
          </div>
        </div>
        <Episodes title={t} season={n} active={e.number} />
      </div>
    </div>
  );
}
