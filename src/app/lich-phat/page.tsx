import { published } from "@/features/catalog/public";
import Link from "next/link";
import { CalendarDays } from "lucide-react";

import { schedule } from "@/features/catalog/schedule";

export const metadata = { title: "Lịch phát" };
export default async function Schedule() {
  const { confirmed, groups } = schedule(await published());
  return <div className="wrap inner schedule">
    <p className="eyebrow">GIỜ VIỆT NAM · UTC+7</p>
    <h1>Lịch phát</h1>
    {!confirmed && <p className="notice"><CalendarDays size={21} /> Chưa có lịch phát mới được xác nhận.</p>}
    {groups.map(([date, rows]) => <section key={date}>
      <h2>{date ? date.split("-").reverse().join("/") : "Đã phát"}</h2>
      {!date && <p className="muted">Các tập này chưa có thông tin ngày giờ phát.</p>}
      {rows?.map(r => <Link className="airing" key={[r.slug,r.season,r.episode].join("/")}
        href={"/anime/" + r.slug + "?mua=" + r.season + "#tap-" + r.episode}>
        {r.time && <strong>{r.time}</strong>}
        <span className="still" style={{ backgroundImage: "url(" + r.art + ")" }} />
        <span><strong>{r.title}</strong><small>Mùa {r.season} · Tập {r.episode} · {r.name}</small></span>
        {date && <small>{r.status === "released" ? "Đã phát" : "Đã xác nhận"}</small>}
      </Link>)}
    </section>)}
  </div>;
}
