import Link from "next/link";
import { Play, ArrowRight } from "lucide-react";
import { Catalog, readFilters } from "@/components/Catalog";
import { History } from "@/features/library/Library";
import { available, featured, watchPath } from "@/features/catalog/catalog";
export default async function Home({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const episodes = available(featured);
  const filters = await readFilters(searchParams);
  return (
    <>
      <section className="hero hero-original">
        <div className="hero-copy wrap">
          <p className="eyebrow">PHIM AI NGUYÊN BẢN</p>
          <h1>{featured.name}</h1>
          <div className="tags"><span>Mạt thế</span><span>Dị năng</span><span>{episodes.length} tập · Vietsub</span></div>
          <p className="hero-blurb">Ren nghe được tương lai đúng 10 giây. Nhưng nhiệm vụ đầu tiên lại bảo cậu đừng cứu người đang gõ cửa.</p>
          <div className="actions">
            {episodes[0] && <Link className="button primary" href={watchPath(featured.slug, episodes[0].number, episodes[0].season)}><Play size={18} fill="currentColor" /> Xem tập {episodes[0].number}</Link>}
            <Link className="button secondary" href={"/anime/" + featured.slug}>Chi tiết <ArrowRight size={15} /></Link>
          </div>
        </div>
      </section>
      <div className="wrap home-body">
        <History />
        <Catalog home filters={filters} />
      </div>
    </>
  );
}
