import { published } from "@/features/catalog/public";
import { Catalog, readFilters } from "@/components/Catalog";
export const metadata = { title: "Khám phá" };
export default async function Discover({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="wrap inner">
      <h1>Khám phá phim AI</h1>
      <Catalog titles={await published()} filters={await readFilters(searchParams)} />
    </div>
  );
}
