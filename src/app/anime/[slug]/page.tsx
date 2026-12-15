import { notFound } from "next/navigation";
import Link from "next/link";
import { Play } from "lucide-react";
import { getTitle, playable, subtitleLabel, titles, watchPath } from "@/features/catalog/catalog";
import { Save } from "@/features/library/Library";
import { Episodes } from "@/components/Episodes";
export const dynamicParams = false;
export function generateStaticParams() { return titles.map(({ slug }) => ({ slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const t = getTitle((await params).slug);
  return t ? { title: t.name, description: t.description } : {};
}
export default async function Detail({ params, searchParams }: { searchParams: Promise<{ mua?: string }>; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t = getTitle(slug);
  if (!t) notFound();
  const requested = Number((await searchParams).mua);
  const season = t.seasons.find(s => s.number === requested) ?? t.seasons[0];
  const episodes = season?.episodes.filter(playable) ?? [];
  const e = episodes[0];
  return (
    <div className="wrap inner">
      <Link className="back" href="/kham-pha">← Khám phá</Link>
      <div className="detail">
        <div className="detail-art" role="img" aria-label={"Ảnh bìa " + t.name} style={{ backgroundImage: "url(" + t.art + ")" }} />
        <div>
          <div className="tags"><span>{t.genre}</span><span>{t.status}</span></div>
          <h1>{t.name}</h1>
          <p className="synopsis">{t.description}</p>
          <p className="muted">{e ? "Mùa " + season.number + " · " + episodes.length + " tập · " + e.language + " · " + subtitleLabel(e.sources[0]) : "Chưa có tập để xem"}</p>
          <div className="actions">
            {e && <Link className="button primary" href={watchPath(slug, e.number, season.number)}><Play size={16} /> Xem tập {e.number}</Link>}
            <Save slug={slug} />
          </div>
        </div>
      </div>
      {season && <Episodes title={t} season={season.number} />}
    </div>
  );
}
