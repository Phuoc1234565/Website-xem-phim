import { notFound } from "next/navigation";
import Link from "next/link";
import { Play } from "lucide-react";
import { getTitle, titles, watchPath } from "@/features/catalog/catalog";
import { Save } from "@/features/library/Library";
import { Episodes } from "@/components/Episodes";
export const dynamicParams = false;
export function generateStaticParams() { return titles.map(({ slug }) => ({ slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const t = getTitle((await params).slug);
  return t ? { title: t.name, description: t.description } : {};
}
export default async function Detail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t = getTitle(slug);
  if (!t) notFound();
  const e = t.episodes.find(({source}) => source.kind === "original");
  return (
    <div className="wrap inner">
      <Link className="back" href="/kham-pha">← Khám phá</Link>
      <div className="detail">
        <div className="detail-art" role="img" aria-label={"Ảnh bìa " + t.name} style={{ backgroundImage: "url(" + t.art + ")" }} />
        <div>
          <div className="tags"><span>{t.genre}</span><span>{e ? "Phim AI nguyên bản" : "Sắp ra mắt"}</span></div>
          <h1>{t.name}</h1>
          <p className="synopsis">{t.description}</p>
          <p className="muted">{e ? "Mùa 1 · " + t.episodes.length + " tập · Thoại Quan Thoại, Vietsub" : "Đang phát triển · Chưa có tập phát hành"}</p>
          <div className="actions">
            {e && <Link className="button primary" href={watchPath(slug, e.number)}><Play size={16} /> Xem tập {e.number}</Link>}
            <Save slug={slug} />
          </div>
        </div>
      </div>
      {e && <Episodes title={t} />}
    </div>
  );
}
