"use client";
import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Play,
  Film,
} from "lucide-react";
import { available, type Title, watchPath } from "../catalog/catalog";
import {
  clock,
  progressKey,
  readProgress,
  readSaved,
  subscribe,
  toggleSaved,
} from "./storage";
import { Cover } from "@/components/Catalog";
const history = (titles:Title[]) =>
  titles
    .flatMap((t) =>
      available(t).flatMap((e) => {
        const p = readProgress(progressKey(t.slug, e.season, e.number));
        return p && (p.positionSeconds > 0 || p.completed) ? [{ t, e, p }] : [];
      }),
    )
    .sort((a, b) => b.p.updatedAt - a.p.updatedAt);

const savedSnapshot = () => JSON.stringify(readSaved());
const empty = () => "[]";
export function Save({ slug }: { slug: string }) {
  const saved: string[] = JSON.parse(
    useSyncExternalStore(subscribe, savedSnapshot, empty),
  );
  const [blocked, setBlocked] = useState(false);
  return (
    <>
      <button
        className="button secondary"
        onClick={() => setBlocked(!toggleSaved(slug))}
        aria-pressed={saved.includes(slug)}
      >
        {saved.includes(slug) ? (
          <BookmarkCheck size={17} />
        ) : (
          <Bookmark size={17} />
        )}
        {saved.includes(slug) ? "Xóa khỏi tủ phim" : "Thêm vào tủ phim"}
      </button>
      {blocked && <small role="status">Trình duyệt đang chặn lưu trữ.</small>}
    </>
  );
}
export function History({titles}:{titles:Title[]}) {
  const featured=titles[0];
  const items: ReturnType<typeof history> = JSON.parse(
    useSyncExternalStore(subscribe, () => JSON.stringify(history(titles)), empty),
  );
  if (!items.length)
    return (
      <section className="resume-section">
        <div className="section-head">
          <h2>Xem tiếp</h2>
          <span className="muted section-note">
            Chưa có lịch sử trên thiết bị này
          </span>
        </div>
        <div className="start-grid">
          {featured && available(featured).filter((_, i, all) => i === 0 || i === all.length - 1).map((e,i) => (
            <Link key={e.season + "/" + e.number} className="start-card"
              href={watchPath(featured.slug, e.number, e.season)}
              style={{ backgroundImage: "url(" + featured.art + ")" }}>
              <span className="start-copy">
                <small>{featured.name} · {e.name}</small>
                <strong><Play size={14} /> {i ? "Xem tập " : "Bắt đầu từ tập "}{e.number}</strong>
              </span>
            </Link>
          ))}
          <Link className="explore-tile" href="/kham-pha">
            <Film size={23} />
            <span>
              Tìm bộ phim đầu tiên<small>Khám phá danh mục</small>
            </span>
            <ArrowUpRight size={19} />
          </Link>
        </div>
      </section>
    );
  return (
    <section className="resume-section">
      <div className="section-head">
        <h2>Xem tiếp</h2>
      </div>
      <div className="start-grid">
        {items.slice(0, 3).map(({ t, e, p }) => (
          <Link
            className="start-card"
            key={progressKey(t.slug, e.season, e.number)}
            href={watchPath(t.slug, e.number, e.season)}
            style={{ backgroundImage: "url(" + t.art + ")" }}
          >
            <span className="start-copy">
              <small>{t.name} · Mùa {e.season}</small>
              <strong>
                <Play size={14} /> Tập {e.number}{" "}
                <em>
                  {p.completed
                    ? "Đã xem"
                    : clock(p.positionSeconds) +
                      " / " +
                      clock(p.durationSeconds)}
                </em>
              </strong>
              <progress value={p.positionSeconds} max={p.durationSeconds} />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
export function Library({titles}:{titles:Title[]}) {
  const saved: string[] = JSON.parse(
    useSyncExternalStore(subscribe, savedSnapshot, empty),
  );
  const list: ReturnType<typeof history> = JSON.parse(
    useSyncExternalStore(subscribe, () => JSON.stringify(history(titles)), empty),
  );
  if (!titles.some(t=>saved.includes(t.slug)))
    return (
      <div className="empty">
        <Bookmark />
        <h2>Tủ phim còn trống</h2>
        <p>Lưu một bộ phim từ trang chi tiết để tìm lại tại đây.</p>
        <Link className="button primary" href="/kham-pha">
          Khám phá phim AI
        </Link>
      </div>
    );
  return (
    <div className="covers">
      {titles
        .filter((t) => saved.includes(t.slug))
        .map((t) => {
          const item = list.find((row) => row.t.slug === t.slug);
          return (
            <article className="saved" key={t.slug}>
              <Cover t={t} />
              {item && (
                <Link href={watchPath(t.slug, item.e.number, item.e.season)}>
                  Tập {item.e.number} ·{" "}
                  {item.p.completed ? "Đã xem" : clock(item.p.positionSeconds)}
                </Link>
              )}
              <Save slug={t.slug} />
            </article>
          );
        })}
    </div>
  );
}
