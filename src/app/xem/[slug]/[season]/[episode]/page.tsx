import Link from "next/link";
import { notFound } from "next/navigation";
import { getTitle, getEpisode, titles, watchPath, sourceLabel } from "@/features/catalog/catalog";
import { progressKey } from "@/features/library/storage";
import { NativePlayer } from "@/features/player/NativePlayer";
import { Episodes } from "@/components/Episodes";
export const dynamicParams = false;
export function generateStaticParams() {
  return titles.flatMap((t) => t.episodes.map((e) => ({ slug: t.slug, season: "1", episode: String(e.number) })));
}
export default async function Watch({ params }: { params: Promise<{ slug: string; season: string; episode: string }> }) {
  const { slug, season, episode } = await params;
  const t = getTitle(slug);
  const e = getEpisode(slug, Number(season), Number(episode));
  if (!t || !e || e.source.kind !== "original") notFound();
  const key = progressKey(slug, 1, e.number);
  const i = t.episodes.indexOf(e), before = t.episodes[i - 1], after = t.episodes[i + 1];
  return (
    <div className="wrap inner watch">
      <Link className="back" href={"/anime/" + slug}>← {t.name}</Link>
      <div className="watch-grid">
        <div>
          <div className="tags"><span>Mùa 1</span><span>{sourceLabel(e.source)}</span></div>
          <h1>Tập {e.number} · {e.name}</h1>
          <NativePlayer key={key} storageKey={key} url={e.source.url} poster={t.art} label={t.name + " · Tập " + e.number} />
          <div className="episode-nav">
            {before && <Link className="button secondary" href={watchPath(slug, before.number)}>← Tập trước</Link>}
            {after && <Link className="button secondary" href={watchPath(slug, after.number)}>Tập sau →</Link>}
          </div>
          <p className="rights">Phim AI nguyên bản · Tranh chuyển động · Thoại Quan Thoại, Vietsub có sẵn trong video.</p>
        </div>
        <Episodes title={t} active={e.number} />
      </div>
    </div>
  );
}
