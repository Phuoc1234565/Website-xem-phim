import { published } from "@/features/catalog/public";
import { Library } from "@/features/library/Library";
export const metadata = { title: "Tủ phim" };
export default async function Shelf() {
  return (
    <div className="wrap inner">
      <h1>Tủ phim</h1>
      <Library titles={await published()} />
    </div>
  );
}
