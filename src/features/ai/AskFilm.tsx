"use client";

import Link from "next/link";
import { ArrowUpRight, BookOpen, PencilLine, Send } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { watchPath } from "../catalog/catalog";
import { progressKey, readProgress, subscribe } from "../library/storage";
import type { FilmAnswer, FilmQuestion, Milestone } from "./types";
import styles from "./AskFilm.module.css";

type Props = { slug: string; name: string; episodes: Milestone[] };
type Result = { state: "idle" | "loading" }
  | { state: "error"; message: string }
  | { state: "done"; answer: FilmAnswer };

const keyOf = (m: Milestone) => m.season + "/" + m.episode;
const label = (m: Milestone) => "Mùa " + m.season + ", Tập " + m.episode;

function lastViewed(slug: string, episodes: Milestone[]) {
  let latest = 0, hint = "";
  for (const m of episodes) {
    const p = readProgress(progressKey(slug, m.season, m.episode));
    if (p && (p.completed || p.positionSeconds > 0) && p.updatedAt > latest) {
      latest = p.updatedAt;
      hint = label(m);
    }
  }
  return hint;
}

function errorMessage(response: Response) {
  if (response.status === 429) {
    const seconds = Number(response.headers.get("Retry-After"));
    return seconds > 0
      ? "Bạn hỏi hơi nhanh. Hãy thử lại sau " + seconds + " giây."
      : "Bạn hỏi hơi nhanh. Hãy chờ một lát rồi thử lại.";
  }
  if (response.status === 404) return "Không tìm thấy phim hoặc tập này. Hãy tải lại trang để kiểm tra danh sách tập.";
  if (response.status === 400 || response.status === 413) return "Hãy kiểm tra mốc và nhập câu hỏi từ 1 đến 300 ký tự.";
  return "Tra cứu đang tạm gián đoạn. Bạn có thể thử lại sau ít phút.";
}

// SessionGate remounts this subtree when the account changes. A progress
// record is only a hint, never the value submitted as the confirmed scope.
export function AskFilm({ slug, name, episodes }: Props) {
  const hint = useSyncExternalStore(subscribe, () => lastViewed(slug, episodes), () => "");
  const [through, setThrough] = useState<Milestone | null>(null);
  const [editing, setEditing] = useState(false);
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<Result>({ state: "idle" });
  const active = useRef<AbortController | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const changeButton = useRef<HTMLButtonElement>(null);
  const loading = result.state === "loading";
  const examples = ["Phim có Vietsub không?", ...episodes.slice(0, 2).map(m =>
    "Tóm tắt " + (m.season === 1 && episodes.every(ep => ep.season === 1) ? "tập " + m.episode : label(m).toLowerCase()),
  )];

  useEffect(() => () => active.current?.abort(), []);

  function clearResult() {
    active.current?.abort();
    setResult({ state: "idle" });
  }

  async function ask() {
    if (editing || !question.trim() || loading) return;
    const request = new AbortController();
    active.current = request;
    setResult({ state: "loading" });
    const body: FilmQuestion = { slug, question: question.trim(), through };
    const timeout = AbortSignal.timeout(12000);
    try {
      const response = await fetch("/api/ai/hoi-phim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify(body),
        signal: AbortSignal.any([request.signal, timeout]),
      });
      if (request.signal.aborted) return;
      if (!response.ok) {
        setResult({ state: "error", message: errorMessage(response) });
        return;
      }
      const answer: FilmAnswer = await response.json();
      if (request.signal.aborted) return;
      const source = answer?.citation;
      const valid = answer?.kind === "answer"
        ? source && through && source.href === watchPath(slug, source.episode, source.season)
          && episodes.some(m => m.season === source.season && m.episode === source.episode)
          && (source.season < through.season ||
            (source.season === through.season && source.episode <= through.episode))
        : !source && (answer?.kind === "intro" || answer?.kind === "unknown");
      setResult(valid && typeof answer.text === "string" && answer.text.trim()
        ? { state: "done", answer }
        : { state: "error", message: "Không thể xác minh kết quả. Hãy thử lại." });
    } catch {
      if (!request.signal.aborted) setResult({
        state: "error",
        message: timeout.aborted ? "Tra cứu mất quá nhiều thời gian. Hãy thử lại."
          : "Không thể kết nối. Hãy kiểm tra mạng rồi thử lại.",
      });
    }
  }

  return (
    <section className={styles.section} id="hoi-phim" aria-labelledby="hoi-phim-title">
      <div className="section-head">
        <h2 id="hoi-phim-title">Hỏi về phim</h2>
        <span className={styles.title}>{name}</span>
      </div>
      <div className={styles.panel}>
        <div className={styles.scope} onKeyDown={event => {
          if (editing && event.key === "Escape") {
            event.preventDefault();
            setEditing(false);
            changeButton.current?.focus();
          }
        }}>
          <div className={styles.row}>
            <strong>{through ? <>Chỉ dùng thông tin đến <span className={styles.mark}>{label(through)}</span></> : "Chưa xem"}</strong>
            <button type="button" ref={changeButton} className={styles.change}
              aria-expanded={editing} aria-controls="chon-moc" onClick={() => {
                clearResult();
                setEditing(!editing);
              }}>
              <PencilLine size={15} aria-hidden />{editing ? "Hủy" : "Đổi mốc"}
            </button>
          </div>
          <div id="chon-moc">
            {editing ? (
              <form className={styles.picker} onSubmit={event => {
                event.preventDefault();
                const choice = new FormData(event.currentTarget).get("through");
                setThrough(episodes.find(m => keyOf(m) === choice) ?? null);
                setEditing(false);
                changeButton.current?.focus();
              }}>
                <label htmlFor="tap-da-xem">Bạn đã xem hết đến tập nào?</label>
                {hint && <p className="muted">Lần xem gần nhất · {hint}</p>}
                <select id="tap-da-xem" name="through" defaultValue={through ? keyOf(through) : ""}>
                  <option value="">Chưa xem</option>
                  {episodes.map(m => <option key={keyOf(m)} value={keyOf(m)}>{label(m)}</option>)}
                </select>
                <button className="button secondary" type="submit">Xác nhận mốc</button>
              </form>
            ) : !through && (
              <p className="muted">Bạn có thể hỏi thông tin chung. Để hỏi về nội dung, hãy chọn tập đã xem hết.</p>
            )}
          </div>
          <p className={styles.local}><BookOpen size={16} aria-hidden />Tra cứu cục bộ có dẫn nguồn</p>
        </div>
        <div className={styles.compose}>
          <form onSubmit={event => { event.preventDefault(); void ask(); }}>
            <label htmlFor="cau-hoi">Câu hỏi của bạn</label>
            <div className={styles.field}>
              <input id="cau-hoi" ref={input} type="text" autoComplete="off"
                placeholder="Bạn muốn biết điều gì?" required maxLength={300}
                value={question} onChange={event => {
                  clearResult();
                  setQuestion(event.target.value);
                }} />
              <button type="submit" className="button primary" disabled={editing || loading || !question.trim()}>
                <Send size={16} aria-hidden />Gửi câu hỏi
              </button>
            </div>
          </form>
          <div className={styles.samples} role="group" aria-label="Câu hỏi mẫu">
            {examples.map(example => (
              <button key={example} type="button" onClick={() => {
                clearResult();
                setQuestion(example);
                input.current?.focus();
              }}>{example}</button>
            ))}
          </div>
          <div role="status" aria-atomic="true">
            {loading && <p className={styles.result}>Đang tra cứu…</p>}
            {result.state === "done" && (
              <div className={styles.result}>
                <p>{result.answer.text}</p>
                {result.answer.citation && (
                  <Link href={result.answer.citation.href} prefetch={false}>
                    Xem lại {label(result.answer.citation)}<ArrowUpRight size={16} aria-hidden />
                  </Link>
                )}
              </div>
            )}
          </div>
          {result.state === "error" && (
            <div className={styles.error} role="alert">
              <p>{result.message}</p>
              <button type="button" className="button secondary" onClick={ask}>Thử lại</button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
