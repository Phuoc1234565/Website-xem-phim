import { published } from "@/features/catalog/public";
import Link from "next/link";
import { Play, ArrowRight } from "lucide-react";
import { Catalog, readFilters } from "@/components/Catalog";
import { History } from "@/features/library/Library";
import { available, watchPath } from "@/features/catalog/catalog";
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const titles = await published();
  const featured = titles[0];
  const episodes = featured ? available(featured) : [];
  const filters = await readFilters(searchParams);
  return (
    <>
      {featured && (
        <section
          className="hero hero-original"
          style={
            featured.slug === "after-zero"
              ? undefined
              : { backgroundImage: "url(" + featured.art + ")" }
          }
        >
          <div className="hero-copy wrap">
            <p className="eyebrow">PHIM AI NGUYÊN BẢN</p>
            <h1>{featured.name}</h1>
            <div className="tags">
              <span>{featured.genre}</span>
              <span>{featured.year}</span>
              <span>{episodes.length} tập</span>
            </div>
            <p className="hero-blurb">{featured.description}</p>
            <div className="actions">
              {episodes[0] && (
                <Link
                  className="button primary"
                  href={watchPath(
                    featured.slug,
                    episodes[0].number,
                    episodes[0].season,
                  )}
                >
                  <Play size={18} fill="currentColor" /> Xem tập{" "}
                  {episodes[0].number}
                </Link>
              )}
              <Link
                className="button secondary"
                href={"/anime/" + featured.slug}
              >
                Chi tiết <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </section>
      )}
      <div className="wrap home-body">
        <History titles={titles} />
        <Catalog titles={titles} home filters={filters} />
      </div>
    </>
  );
}
