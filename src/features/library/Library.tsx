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
import { titles, watchPath, featured } from "../catalog/catalog";
import {
  clock,
  progressKey,
  readProgress,
  readSaved,
  subscribe,
  toggleSaved,
} from "./storage";
import { Cover } from "@/components/Catalog";
const history = () =>
  titles
    .flatMap((t) =>
      t.episodes.flatMap((e) => {
        const p = readProgress(progressKey(t.slug, 1, e.number));
        return p && (p.positionSeconds > 0 || p.completed) ? [{ t, e, p }] : [];
      }),
    )
    .sort((a, b) => b.p.updatedAt - a.p.updatedAt);
const historySnapshot = () => JSON.stringify(history());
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
export function History() {
  const items: ReturnType<typeof history> = JSON.parse(
    useSyncExternalStore(subscribe, historySnapshot, empty),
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
          <Link
            className="start-card"
            href={watchPath(featured.slug, 1)}
            style={{ backgroundImage: "url(/art/after-zero.webp)" }}
          >
            <span className="start-copy">
              <small>{featured.name} · {featured.episodes.length} tập</small>
              <strong>
                <Play size={14} /> Bắt đầu từ tập 1
              </strong>
            </span>
          </Link>
          <Link
            className="start-card"
            href={watchPath(featured.slug, featured.episodes.length)}
            style={{ backgroundImage: "url(/art/after-zero.webp)" }}
          >
            <span className="start-copy">
              <small>{featured.name} · {featured.episodes[featured.episodes.length - 1]?.name}</small>
              <strong>
                <Play size={14} /> Xem tập {featured.episodes.length}
              </strong>
            </span>
          </Link>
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
            key={t.slug + e.number}
            href={watchPath(t.slug, e.number)}
            style={{ backgroundImage: "url(" + t.art + ")" }}
          >
            <span className="start-copy">
              <small>{t.name}</small>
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
export function Library() {
  const saved: string[] = JSON.parse(
    useSyncExternalStore(subscribe, savedSnapshot, empty),
  );
  const list: ReturnType<typeof history> = JSON.parse(
    useSyncExternalStore(subscribe, historySnapshot, empty),
  );
  if (!saved.length)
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
                <Link href={watchPath(t.slug, item.e.number)}>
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
