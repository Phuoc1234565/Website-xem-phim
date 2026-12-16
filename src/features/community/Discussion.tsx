"use client";

import Link from "next/link";
import { EyeOff, Flag, LockKeyhole, Pencil, Send, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { community } from "./client";
import type { CommentPage, CommentRow, CommunityAction } from "./types";
import styles from "./Discussion.module.css";

type Film = { slug: string; episodes: { season: number; episode: number }[] };
type Decision = "edit" | "delete" | "report" | "hide";
type Selection = { action: Decision; row: CommentRow };
type Saved = (message: string) => void;
const dates = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short",
});
const labels = {
  edit: ["Sửa bình luận", "Lưu thay đổi", "Đã cập nhật bình luận."],
  delete: ["Xóa bình luận này?", "Xác nhận xóa", "Đã xóa bình luận."],
  report: ["Gửi bình luận này cho quản trị viên?", "Gửi báo cáo", "Đã gửi báo cáo cho quản trị viên."],
  hide: ["Ẩn bình luận này khỏi thảo luận?", "Xác nhận ẩn", "Đã ẩn bình luận."],
};

function failure(error: unknown) {
  return error instanceof Error ? error.message : "Kết nối bị gián đoạn. Hãy thử lại.";
}

function useSave(onSaved: Saved) {
  const active = useRef<AbortController | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => () => active.current?.abort(), []);
  async function submit(command: CommunityAction, message: string) {
    if (active.current || !navigator.onLine) return;
    const request = new AbortController();
    active.current = request;
    setSaving(true);
    setError("");
    try {
      const response = await community(command, request.signal);
      if (!("ok" in response) || !response.ok) throw Error("Chưa xác nhận được thao tác.");
      if (!request.signal.aborted) onSaved(message);
    } catch (err) {
      if (!request.signal.aborted) setError(failure(err));
    } finally {
      active.current = null;
      if (!request.signal.aborted) setSaving(false);
    }
  }
  return { saving, error, submit };
}

function BodyField({ body, change, editing }: {
  body: string; change: (value: string) => void; editing?: boolean;
}) {
  return (
    <label className={styles.field}>
      <span className={styles.row}>
        {editing ? "Nội dung đã sửa" : "Bình luận của bạn"}
        <small aria-hidden>{body.length} / 800</small>
      </span>
      <textarea value={body} onChange={e => change(e.target.value)} required
        autoComplete="off" maxLength={800} rows={4} placeholder="Chia sẻ cảm nhận của bạn…" />
    </label>
  );
}

function Composer({ film, watched, saved }: { film: Film; watched: string[]; saved: Saved }) {
  const choices = film.episodes.map(ep => ({
    key: [film.slug, ep.season, ep.episode].join("/"),
    label: "Mùa " + ep.season + ", Tập " + ep.episode,
  }));
  const [item, setItem] = useState(choices[0].key);
  const [scope, setScope] = useState("");
  const [body, setBody] = useState("");
  const { submit, saving, error } = useSave(saved);
  const watchedEpisode = watched.includes(item);
  const allowed = scope === "public" || (scope === "spoiler" && watchedEpisode);
  return (
    <form onSubmit={e => {
      e.preventDefault();
      if (!allowed || !body.trim()) return;
      void submit({ action: "create", item, body: body.trim(), spoiler: scope === "spoiler" }, "Đã đăng bình luận.");
    }}>
      <fieldset className={styles.composer} disabled={saving}>
        <label className={styles.field}>Tập được nhắc đến
          <select value={item} onChange={e => {
            setItem(e.target.value);
            setScope("");
          }}>
            {choices.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
          </select>
        </label>
        <label className={styles.field}>Phạm vi hiển thị
          <select value={scope} onChange={e => setScope(e.target.value)} required>
            <option value="">Chọn phạm vi</option>
            <option value="public">Công khai, không kể tình tiết</option>
            <option disabled={!watchedEpisode} value="spoiler">Chỉ người đã xem hết tập</option>
          </select>
        </label>
        <small>{watchedEpisode
          ? "Nếu có tiết lộ tình tiết, hãy chọn chỉ người đã xem hết tập."
          : "Xem hết tập và đồng bộ tiến độ để thảo luận về tình tiết."}</small>
        <BodyField body={body} change={setBody} />
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <button type="submit" className="button primary" disabled={!allowed || !body.trim() || saving}>
          <Send size={16} aria-hidden />{saving ? "Đang đăng…" : "Đăng bình luận"}
        </button>
      </fieldset>
    </form>
  );
}

function Mark({ row, queue }: { row: CommentRow; queue: boolean }) {
  const [slug, season, episode] = row.item.split("/");
  return (
    <span className={styles.mark}>
      {row.spoiler && <><LockKeyhole size={14} aria-hidden /> Có tiết lộ · </>}
      {queue && slug + " · "}Mùa {season}, Tập {episode}
    </span>
  );
}

function ActionDialog({ selection, close, saved }: {
  selection: Selection; close: () => void; saved: Saved;
}) {
  const { action, row } = selection;
  const [title, button, notice] = labels[action];
  const [body, setBody] = useState(row.body);
  const ref = useRef<HTMLDialogElement>(null);
  const { submit, saving, error } = useSave(saved);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  function cancel() {
    if (saving) return;
    ref.current?.close();
    close();
  }
  return (
    <dialog ref={ref} aria-labelledby="xac-nhan-binh-luan" className={styles.dialog}
      onCancel={e => { e.preventDefault(); cancel(); }}>
      <form onSubmit={e => {
        e.preventDefault();
        if (action === "edit" && !body.trim()) return;
        void submit(action === "edit"
          ? { action, id: row.id, body: body.trim() }
          : { action, id: row.id }, notice);
      }}>
        <h3 id="xac-nhan-binh-luan">{title}</h3>
        <Mark row={row} queue={action === "hide"} />
        {action === "edit" ? <>
          <p className="muted">{row.spoiler ? "Chỉ người đã xem hết tập này mới đọc được." : "Bình luận công khai. Không kể tình tiết phim."}</p>
          <BodyField body={body} change={setBody} editing />
        </> : <p className={styles.body}>{body}</p>}
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <div className={styles.tools}>
          <button type="button" disabled={saving} className="button secondary" onClick={cancel}>Hủy</button>
          <button type="submit" className="button primary" disabled={saving || (action === "edit" && !body.trim())}>
            {saving ? "Đang gửi…" : button}
          </button>
        </div>
      </form>
    </dialog>
  );
}

// SessionGate and ConnectionGuard unmount this subtree on account changes and disconnects.
export function CommunityFeed({ film }: { film?: Film }) {
  const slug = film?.slug;
  const [page, setPage] = useState<CommentPage>();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selection, select] = useState<Selection>();
  // Remember only cursors. Every page, including a return visit, is re-authorized.
  const [trail, setTrail] = useState<string[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const request = new AbortController();
    const before = trail.at(-1);
    community(slug ? { action: "list", slug, before } : { action: "queue", before }, request.signal)
      .then(result => {
        if (request.signal.aborted) return;
        if (!("items" in result)) throw Error("Chưa nhận được danh sách bình luận.");
        setPage(result);
      })
      .catch(err => { if (!request.signal.aborted) setError(failure(err)); });
    return () => request.abort();
  }, [slug, trail]);
  function load(cursors: string[], message = "") {
    select(undefined);
    setNotice(message);
    setError("");
    setPage(undefined);
    setTrail(cursors);
    heading.current?.focus();
  }
  const saved: Saved = message => load([], message);
  return (
    <>
      <div className={styles.row}>
        <h3 ref={heading} tabIndex={-1}>{film ? "Bình luận mới nhất" : "Bình luận cần xem xét"}</h3>
        {page && <button className={styles.action} onClick={() => load([])}>Làm mới</button>}
      </div>
      <div role="status" aria-atomic="true">
        {notice && <p className={styles.success}>{notice}</p>}
        {!page && !error && <p className="muted">Đang tải bình luận…</p>}
      </div>
      {error && <div className={styles.row} role="alert">
        <p className={styles.error}>{error}</p>
        <button className="button secondary" onClick={() => load([...trail], notice)}>Thử lại</button>
      </div>}
      {page && <div className={film ? styles.columns : undefined}>
        {film && <div className={styles.write}>
          {page.canPost
            ? <Composer film={film} watched={page.watched} saved={saved} />
            : <>
              <p>Khách có thể đọc các bình luận công khai.</p>
              <Link className="button secondary" prefetch={false}
                href={"/tai-khoan?next=" + encodeURIComponent("/anime/" + film.slug + "#thao-luan")}>
                Đăng nhập để bình luận
              </Link>
            </>}
        </div>}
        <div className={styles.list}>
          {!page.items.length && <p className={styles.empty}>
            {film ? "Chưa có bình luận nào trong phạm vi bạn đã xem." : "Chưa có báo cáo nào cần xử lý."}
          </p>}
          {page.items.map(row => (
            <article key={row.id} className={styles.entry}>
              <div className={styles.row}>
                <strong>{film ? row.mine ? "Bạn" : "Thành viên" : row.reports + " báo cáo"}</strong>
                <time dateTime={row.createdAt}>{dates.format(new Date(row.createdAt))}</time>
              </div>
              <Mark row={row} queue={!film} />
              <p className={styles.body}>{row.body}</p>
              <div className={styles.tools}>
                {!film ? <button className={styles.action} onClick={() => select({ action: "hide", row })}>
                  <EyeOff size={16} aria-hidden />Ẩn bình luận
                </button> : page.canPost && (row.mine ? <>
                  <button className={styles.action} onClick={() => select({ action: "edit", row })}>
                    <Pencil size={15} aria-hidden />Sửa
                  </button>
                  <button className={styles.action} onClick={() => select({ action: "delete", row })}>
                    <Trash2 size={15} aria-hidden />Xóa
                  </button>
                </> : <button className={styles.action} onClick={() => select({ action: "report", row })}>
                  <Flag size={15} aria-hidden />Báo cáo
                </button>)}
              </div>
            </article>
          ))}
          {(trail.length > 0 || page.next) && <div className={styles.tools}>
            {trail.length > 0 && <button className="button secondary" onClick={() => load(trail.slice(0, -1))}>Trang trước</button>}
            {page.next && <button className="button secondary" onClick={() => load([...trail, page.next!])}>Trang sau</button>}
          </div>}
        </div>
      </div>}
      {selection && <ActionDialog selection={selection} saved={saved} close={() => select(undefined)} />}
    </>
  );
}

export function Discussion(film: Film) {
  return (
    <section id="thao-luan" aria-labelledby="tieu-de-thao-luan" className={styles.section}>
      <div className="section-head"><h2 id="tieu-de-thao-luan">Thảo luận</h2></div>
      <p className={styles.scope}>
        <LockKeyhole size={16} aria-hidden />
        Bình luận có tiết lộ tình tiết chỉ hiện khi bạn đã xem hết tập tương ứng.
      </p>
      <CommunityFeed film={film} />
    </section>
  );
}
