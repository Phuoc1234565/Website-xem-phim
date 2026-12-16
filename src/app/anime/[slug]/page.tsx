import { published } from "@/features/catalog/public";
import { notFound } from "next/navigation";
import Link from "next/link";
import { MessageCircleQuestion, MessagesSquare, Play } from "lucide-react";
import { Discussion } from "@/features/community/Discussion";
import { communityEnabled } from "@/features/community/config";
import { AskFilm } from "@/features/ai/AskFilm";
import { available, playable, subtitleLabel, watchPath } from "@/features/catalog/catalog";
import { Save } from "@/features/library/Library";
import { Episodes } from "@/components/Episodes";
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const {slug} = await params;
  const t=(await published()).find(row=>row.slug===slug);
  return t ? { title: t.name, description: t.description } : {};
}
export default async function Detail({ params, searchParams }: { searchParams: Promise<{ mua?: string }>; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t=(await published()).find(row=>row.slug===slug);
  if (!t) notFound();
  const requested = Number((await searchParams).mua);
  const season = t.seasons.find(s => s.number === requested) ?? t.seasons[0];
  const episodes = season?.episodes.filter(playable) ?? [];
  const e = episodes[0];
  const released = available(t);
  const discuss = released.length > 0 && communityEnabled();
  const milestones = released.map(ep => ({ season: ep.season, episode: ep.number }));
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
            {released.length > 0 && <a className="button secondary" href="#hoi-phim"><MessageCircleQuestion size={17} aria-hidden /> Hỏi về phim</a>}
            {discuss && <a className="button secondary" href="#thao-luan"><MessagesSquare size={17} aria-hidden /> Thảo luận</a>}
          </div>
        </div>
      </div>
      {season && <Episodes title={t} season={season.number} />}
      {released.length > 0 && (
        <AskFilm
          key={slug + ":" + released.map(ep => ep.sources[0].id).join(",")}
          slug={slug} name={t.name}
          episodes={milestones}
        />
      )}
      {discuss && <Discussion key={slug + released.map(ep => ep.sources[0].id).join(",")} slug={slug} episodes={milestones} />}
    </div>
  );
}
