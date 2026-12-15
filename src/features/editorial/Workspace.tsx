"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  ArrowLeft,
  ChevronRight,
  Clapperboard,
  Files,
  History,
  Inbox,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { subscribe } from "../library/storage";
import { accountOwner } from "../library/account-store";
import {
  actions,
  reasons,
  content,
  current,
  type Desk,
  type Draft,
  type Item,
} from "./types";

const sections = [
  ["Phim & tập", Clapperboard],
  ["Hàng chờ duyệt", Inbox],
  ["Nguồn & quyền", ShieldCheck],
  ["Nhật ký", History],
] as const;
const dates = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  dateStyle: "short",
  timeStyle: "short",
});
const blank: Draft = {
  title: "",
  name: "",
  year: new Date().getFullYear(),
  quarter: "Đông",
  description: "",
  genre: "",
  language: "",
  cut: "",
  asset: "",
  captions: "none",
  rights: "",
  evidence: "",
  scheduledAt: "",
  expires: "",
  checked: false,
};
const status = (i: Item) =>
  i.state === "review"
    ? "Chờ duyệt"
    : i.state === "draft"
      ? i.feedback
        ? "Trả về"
        : "Bản nháp"
      : !i.live
        ? "Đã ẩn"
        : current(i)?.valid
          ? "Đang phát"
          : "Ngừng phát";
const labels = [
  "Tất cả",
  "Bản nháp",
  "Chờ duyệt",
  "Trả về",
  "Đang phát",
  "Đã ẩn",
  "Ngừng phát",
];
type Action = keyof typeof actions;
type Send = (op: Action, item: string, data?: object) => Promise<void>;
async function loadDesk(): Promise<Desk> {
  const res = await fetch("/api/quan-tri", { cache: "no-store" });
  const result = await res.json();
  if (!res.ok) throw new Error(result.error);
  return result;
}

export function Workspace() {
  const owner = useSyncExternalStore(subscribe, accountOwner, () => null);
  const [desk, setDesk] = useState<Desk>();
  const [error, fail] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, notice] = useState("");
  const [tab, setTab] = useState(0);
  const [filter, setFilter] = useState("Tất cả");
  const [selection, select] = useState("");
  useEffect(() => {
    let active = true;
    loadDesk()
      .then((d) => {
        if (active) setDesk(d);
      })
      .catch((e) => {
        if (active) fail(e.message);
      });
    return () => {
      active = false;
    };
  }, []);
  if (!desk || desk.actor !== owner)
    return (
      <div className="wrap inner" role="status">
        {error || "Đang tải danh sách…"}{" "}
        {error && (
          <button
            className="button secondary"
            onClick={() => location.reload()}
          >
            Thử lại
          </button>
        )}
      </div>
    );
  const admin = desk.role === "admin";
  const selected = desk.items.find((i) => i.id === selection);
  const list = desk.items.filter((i) =>
    tab === 1
      ? i.state === "review"
      : filter === "Tất cả" || status(i) === filter,
  );
  function navigate(id = "", section = tab) {
    setTab(section);
    setFilter("Tất cả");
    select(id);
    notice("");
    fail("");
    window.scrollTo(0, 0);
  }
  const send: Send = async (action, item, extra = {}) => {
    if (busy) return;
    setBusy(true);
    fail("");
    notice("");
    try {
      const response = await fetch("/api/quan-tri", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          item,
          version: selected?.version ?? 0,
          ...extra,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      const update = await loadDesk();
      setDesk(update);
      select(item);
      notice(
        {
          save: "Đã lưu bản nháp.",
          submit: "Đã gửi duyệt.",
          publish: "Đã phát hành.",
          return: "Đã trả về biên tập.",
          hide: "Đã ẩn tập.",
          rollback: "Đã khôi phục bản phát.",
        }[action],
      );
    } catch (err) {
      fail(err instanceof Error ? err.message : "Chưa lưu được thay đổi.");
    } finally {
      setBusy(false);
      window.scrollTo(0, 0);
    }
  };
  return (
    <div className="wrap studio">
      <aside>
        <p className="eyebrow">{admin ? "QUẢN TRỊ VIÊN" : "BIÊN TẬP VIÊN"}</p>
        <nav aria-label="Quản trị nội dung">
          {sections.map(([title, Icon], i) =>
            i === 3 && !admin ? null : (
              <button
                key={title}
                disabled={busy}
                aria-current={tab === i ? "page" : undefined}
                onClick={() => navigate("", i)}
              >
                <Icon size={18} />
                {title}
                {i === 1 && (
                  <b>
                    {desk.items.filter((row) => row.state === "review").length}
                  </b>
                )}
              </button>
            ),
          )}
        </nav>
      </aside>
      <div className="work">
        {selection && (
          <button
            disabled={busy}
            className="text-btn"
            onClick={() => navigate()}
          >
            <ArrowLeft size={16} />
            Danh sách
          </button>
        )}
        <div className="work-head">
          <h1>
            {selection
              ? selected
                ? content(selected).title
                : "Tạo phim & tập"
              : sections[tab][0]}
          </h1>
          {!selection && tab === 0 && !admin && (
            <button className="button primary" onClick={() => navigate("new")}>
              <Plus size={17} />
              Tạo nháp
            </button>
          )}
          {selected && <span className="state">{status(selected)}</span>}
        </div>
        {busy && <p role="status">Đang lưu…</p>}
        {note && (
          <p role="status" className="ed-note">
            {note}
          </p>
        )}
        {error && (
          <p role="alert" className="ed-error">
            {error} <button onClick={() => location.reload()}>Tải lại</button>
          </p>
        )}
        {selection ? (
          <Editor
            key={selection + "-" + selected?.version}
            row={selected}
            desk={desk}
            send={send}
            busy={busy}
          />
        ) : tab === 3 ? (
          <div className="records">
            {!desk.events.length && (
              <p className="empty">Chưa có thao tác nào.</p>
            )}
            {desk.events.map((log) => (
              <article key={log.seq}>
                <strong>
                  {actions[log.action]} · {log.item}
                </strong>
                <small>
                  {dates.format(new Date(log.happened_at))} · {log.actor}
                </small>
                <p>
                  Bản phát {log.before_rev ?? "—"} → {log.after_rev ?? "—"}
                  {log.reason && " · " + reasons[log.reason]}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <>
            {tab === 2 && (
              <section className="panel">
                <h2>Nguồn đã đăng ký</h2>
                {!desk.assets.length && <p>Chưa có nguồn được phân công.</p>}
                {desk.assets.map((a) => (
                  <p key={a.id}>
                    {a.label} ·{" "}
                    {a.burned
                      ? "Vietsub trong hình"
                      : a.vtt
                        ? "Có WebVTT"
                        : "Không phụ đề"}
                    {!a.enabled && " · Đã khóa"}
                  </p>
                ))}
              </section>
            )}
            {tab !== 1 && (
              <label className="filter-state">
                Trạng thái
                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                >
                  {labels.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            )}
            {!list.length && (
              <p className="empty">
                {tab === 1 ? "Không có tập chờ duyệt." : "Chưa có tập phù hợp."}
              </p>
            )}
            <div className="records">
              {list.map((i) => {
                const body = content(i);
                return (
                  <button key={i.id} onClick={() => navigate(i.id)}>
                    <span className="ed-number">
                      {String(i.episode).padStart(2, "0")}
                    </span>
                    <span>
                      <strong>{body.title}</strong>
                      <small>
                        Mùa {i.season} · Tập {i.episode} · {body.name}
                      </small>
                      {tab === 2 && (
                        <small>
                          {body.rights === "project"
                            ? "Tự sở hữu"
                            : body.rights === "licensed"
                              ? "Được cấp phép"
                              : "Thiếu quyền"}{" "}
                          ·{" "}
                          {body.expires
                            ? dates.format(new Date(body.expires))
                            : "Không thời hạn"}
                        </small>
                      )}
                    </span>
                    <span className="state">{status(i)}</span>
                    <ChevronRight size={17} />
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Editor({
  row,
  desk,
  send,
  busy,
}: {
  row?: Item;
  desk: Desk;
  send: Send;
  busy: boolean;
}) {
  const admin = desk.role === "admin";
  const [draft, setDraft] = useState<Draft>(row ? content(row) : blank);
  const [slug, setSlug] = useState(row?.slug ?? "");
  const [season, setSeason] = useState(row?.season ?? 1);
  const [episode, setEpisode] = useState(row?.episode ?? 1);
  const [dirty, mark] = useState(false);
  const [played, play] = useState(false);
  const [feedback, reply] = useState("");
  const [reason, choose] = useState("");
  const [rev, version] = useState(0);
  const id = row?.id ?? [slug, season, episode].join("/");
  const pack = desk.assets.find((p) => p.id === draft.asset);
  const preview = "/api/quan-tri/preview/" + draft.asset + "/";
  const locked = admin || row?.state === "review";
  const canUndo =
    row?.history.filter((r) => r.valid && r.rev !== row.live) ?? [];
  function change(fields: Partial<Draft>) {
    setDraft({ ...draft, ...fields });
    mark(true);
  }
  function field(
    label: string,
    key:
      | "title"
      | "name"
      | "genre"
      | "language"
      | "cut"
      | "expires"
      | "scheduledAt",
    max = 140,
  ) {
    return (
      <label>
        {label}
        <input
          value={draft[key]}
          maxLength={max}
          placeholder={
            key === "expires" || key === "scheduledAt"
              ? "YYYY-MM-DDThh:mm+07:00"
              : undefined
          }
          onChange={(e) => change({ [key]: e.target.value })}
        />
      </label>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!locked) void send("save", id, { body: draft });
      }}
    >
      {row?.feedback && (
        <p className="ed-error">Yêu cầu sửa · {row.feedback}</p>
      )}
      {row?.live && (
        <p className="ed-note">
          Bản #{row.live} ·{" "}
          {current(row)?.valid
            ? "Đang hiển thị"
            : "Đã hết quyền hoặc bị khóa nguồn"}
        </p>
      )}
      <fieldset className="panel" disabled={busy || locked}>
        <h2>Thông tin phim</h2>
        <div className="ed-grid">
          {field("Tên phim", "title")}
          <label>
            Slug phim
            <input
              required
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              maxLength={100}
              disabled={!!row}
              value={slug}
              placeholder="ten-phim"
              onChange={(e) => setSlug(e.target.value)}
            />
          </label>
          <label>
            Số mùa
            <input
              required
              type="number"
              min={1}
              max={999}
              disabled={!!row}
              value={season}
              onChange={(e) => setSeason(+e.target.value)}
            />
          </label>
          <label>
            Số tập
            <input
              required
              type="number"
              min={1}
              max={99999}
              disabled={!!row}
              value={episode}
              onChange={(e) => setEpisode(+e.target.value)}
            />
          </label>
          {field("Tên tập", "name")}
          {field("Thể loại", "genre", 80)}
          <label>
            Năm
            <input
              type="number"
              min="1900"
              max="2099"
              value={draft.year}
              onChange={(e) => change({ year: +e.target.value })}
            />
          </label>
          <label>
            Quý
            <select
              value={draft.quarter}
              onChange={(e) => change({ quarter: e.target.value })}
            >
              {["Xuân", "Hạ", "Thu", "Đông"].map((q) => (
                <option key={q}>{q}</option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Mô tả phim
          <textarea
            aria-label="Mô tả phim"
            maxLength={1800}
            value={draft.description}
            onChange={(e) => change({ description: e.target.value })}
          />
        </label>
        {field("Giờ phát đã xác nhận (nếu có)", "scheduledAt")}
        <small>
          Để trống khi chưa có lịch. Chỉ phát hành thủ công khi đã đến giờ.
        </small>
      </fieldset>
      <section className="panel">
        <h2>Nguồn và phụ đề</h2>
        <fieldset className="ed-grid" disabled={busy || locked}>
          <label>
            Nguồn MP4
            <select
              value={draft.asset}
              onChange={(e) => {
                const a = desk.assets.find((p) => p.id === e.target.value);
                change({
                  asset: e.target.value,
                  checked: false,
                  captions: a?.burned
                    ? "burned-in"
                    : a?.vtt
                      ? "webvtt"
                      : "none",
                });
                play(false);
              }}
            >
              <option value="">Chọn bản đã kiểm tra</option>
              {desk.assets
                .filter(
                  (a) =>
                    admin ||
                    a.owner_id === desk.actor ||
                    row?.draft?.asset === a.id ||
                    row?.history.some((r) => r.body.asset === a.id),
                )
                .map((a) => (
                  <option key={a.id} disabled={!a.enabled} value={a.id}>
                    {a.label}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Phụ đề
            <select
              value={draft.captions}
              onChange={(e) => {
                change({
                  captions: e.target.value as Draft["captions"],
                  checked: false,
                });
                play(false);
              }}
            >
              {pack?.burned ? (
                <option value="burned-in">Vietsub trong hình</option>
              ) : (
                <>
                  <option value="none">Không phụ đề</option>
                  {pack?.vtt && (
                    <option value="webvtt">WebVTT tiếng Việt</option>
                  )}
                </>
              )}
            </select>
          </label>
          {field("Ngôn ngữ thoại", "language", 60)}
          {field("Bản dựng", "cut", 100)}
        </fieldset>
        {pack?.enabled && (
          <>
            <h3>Xem thử riêng</h3>
            <video
              key={preview + draft.captions}
              poster={preview + "poster.webp"}
              src={preview + "video.mp4"}
              controls
              playsInline
              preload="metadata"
              onPlaying={() => play(true)}
              aria-label="Xem thử riêng"
            >
              {draft.captions === "webvtt" && (
                <track
                  label="Vietsub"
                  kind="subtitles"
                  srcLang="vi"
                  default
                  src={preview + "sub.vtt"}
                />
              )}
            </video>
            <label className="attest">
              <input
                type="checkbox"
                checked={draft.checked}
                disabled={locked || busy || (!played && !draft.checked)}
                onChange={(e) => change({ checked: e.target.checked })}
              />
              Đã xem thử, kiểm tra tiếng và phụ đề
            </label>
          </>
        )}
      </section>
      <fieldset className="panel" disabled={busy || locked}>
        <h2>Hồ sơ quyền</h2>
        <div className="ed-grid">
          <label>
            Loại quyền
            <select
              value={draft.rights}
              onChange={(e) =>
                change({ rights: e.target.value as Draft["rights"] })
              }
            >
              <option value="">Chưa khai báo</option>
              <option value="project">Tự sở hữu</option>
              <option value="licensed">Được cấp phép</option>
            </select>
          </label>
          {field("Hết hạn (nếu có)", "expires")}
        </div>
        <label>
          Bằng chứng nội bộ
          <textarea
            aria-label="Bằng chứng nội bộ"
            maxLength={2000}
            value={draft.evidence}
            onChange={(e) => change({ evidence: e.target.value })}
            placeholder="Mô tả quyền phát và mã tài liệu đối chiếu"
          />
        </label>
      </fieldset>
      {!locked && (
        <div className="actions">
          <button className="button primary" disabled={busy} type="submit">
            {row?.state === "idle" ? "Lưu thành nháp mới" : "Lưu nháp"}
          </button>
          {row?.state === "draft" && (
            <button
              disabled={busy || dirty}
              className="button secondary"
              type="button"
              onClick={() => send("submit", id)}
            >
              Gửi duyệt
            </button>
          )}
          {dirty && <small>Lưu thay đổi trước khi gửi duyệt.</small>}
        </div>
      )}
      {row && (
        <section className="panel">
          <h2>
            <Files size={19} /> Lịch sử phiên bản
          </h2>
          {!row.history.length && <p>Chưa có bản phát hành.</p>}
          {row.history.map((r) => (
            <details key={r.rev}>
              <summary>
                #{r.rev} · {r.body.name} · {dates.format(new Date(r.released))}
                {!r.valid && " · Không còn hiệu lực"}
              </summary>
              <p>
                {r.body.title} · {r.body.cut} · {r.body.language} ·{" "}
                {r.body.captions}
              </p>
              <p>
                {r.body.evidence} · {r.body.expires || "Không thời hạn"}
              </p>
            </details>
          ))}
        </section>
      )}
      {admin && row && (
        <fieldset disabled={busy} className="panel">
          <h2>Quyết định</h2>
          {row.state === "review" && (
            <>
              <button
                type="button"
                className="button primary"
                onClick={() => send("publish", id)}
              >
                Phát hành
              </button>
              <label>
                Yêu cầu chỉnh sửa
                <textarea
                  maxLength={500}
                  value={feedback}
                  onChange={(e) => reply(e.target.value)}
                />
              </label>
            </>
          )}
          <label>
            Lý do
            <select value={reason} onChange={(e) => choose(e.target.value)}>
              <option value="">Chọn lý do trả về, ẩn hoặc quay lui</option>
              {Object.entries(reasons).map(([k, v]) => (
                <option value={k} key={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <div className="actions">
            {row.state === "review" && (
              <button
                type="button"
                className="button secondary"
                disabled={!reason || !feedback.trim()}
                onClick={() => send("return", id, { reason, feedback })}
              >
                Trả về
              </button>
            )}
            {row.live && (
              <button
                type="button"
                className="button secondary"
                disabled={!reason}
                onClick={() => send("hide", id, { reason })}
              >
                Ẩn tập
              </button>
            )}
          </div>
          {!!canUndo.length && (
            <>
              <label>
                Phiên bản khôi phục
                <select value={rev} onChange={(e) => version(+e.target.value)}>
                  <option value={0}>Chọn bản đã phát hành</option>
                  {canUndo.map((r) => (
                    <option key={r.rev} value={r.rev}>
                      #{r.rev} · {r.body.name}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                disabled={!reason || !rev}
                className="button secondary"
                onClick={() => send("rollback", id, { reason, rev })}
              >
                Quay lui
              </button>
            </>
          )}
        </fieldset>
      )}
    </form>
  );
}
