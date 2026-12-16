import { published } from "@/features/catalog/public";
import { asksForMonster, searchTitles } from "@/features/catalog/search";
import { hasMonster } from "@/features/ai/subjects";
import { Catalog, readFilters } from "@/components/Catalog";
export const metadata = { title: "Khám phá" };
export default async function Discover({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [titles, filters] = await Promise.all([published(), readFilters(searchParams)]);
  const monsterFilms = new Set<string>();
  if (asksForMonster(filters.q ?? "")) {
    for (const film of titles) {
      if (await hasMonster(film)) monsterFilms.add(film.slug);
    }
  }
  // With no search or filters, keep the original GĐ3 browse view.
  const search = Object.values(filters).some(Boolean)
    ? searchTitles(filters, titles, monsterFilms)
    : undefined;
  return (
    <div className="wrap inner">
      <h1>Khám phá phim AI</h1>
      <Catalog titles={titles} filters={filters} search={search} />
    </div>
  );
}
