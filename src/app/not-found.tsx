import Link from "next/link";
export const metadata = { title: "Không tìm thấy phim hoặc tập" };

export default function Missing() {
  return (
    <div className="wrap inner empty">
      <small>404</small>
      <h1>Không tìm thấy phim hoặc tập này</h1>
      <Link className="button primary" href="/kham-pha">
        Trở về khám phá
      </Link>
    </div>
  );
}
