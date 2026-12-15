"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { subtitleLabel, type Source } from "../catalog/catalog";
import { attach } from "./source-adapter";
import { RotateCcw } from "lucide-react";
import { accountOwner, syncAccount } from "../library/account-store";
import { clampPosition, readProgress, saveProgress } from "../library/storage";
type Props = {
  storageKey: string;
  source: Source;
  next?: string;
  auto: boolean;
  onEnd: () => void;
  poster: string;

  label: string;
};
// Only an actual ended event can authorize playback on the next route.
let continuation: string | undefined;
export function Player({ sources, next, ...props }: Pick<Props, "storageKey" | "poster" | "label" | "next"> & {
  sources: Source[]; language: string;
}) {
  const router = useRouter();
  const [index, select] = useState(0);
  const pathname = usePathname();
  const [continued] = useState(() => continuation === pathname);
  const [auto, toggle] = useState(continued);
  useEffect(() => { continuation = undefined; }, []);
  const source = sources[index];
  const native = source.kind === "mp4" || source.kind === "hls";
  const onEnd = () => {
    if (auto && next) {
      continuation = next;
      router.push(next);
    }
  };
  return <>
    {sources.length > 1 && <label>Nguồn phát <select className="select" value={index}
      onChange={event => select(Number(event.target.value))}>
      {sources.map((s,i) => <option key={s.id} value={i}>{s.label}</option>)}
    </select></label>}
    {native ? <NativePlayer key={source.id + source.url} {...props} source={source} auto={continued && index === 0} onEnd={onEnd} />
      : source.kind === "external" ?
        <a className="button primary" target="_blank" rel="noreferrer" href={source.url}>Xem ở nguồn chính thức ↗</a>
      : <div className="screen yt"><iframe title={props.label} src={source.url} allowFullScreen /></div>}
    <p className="rights">{source.label} · {props.language} · {subtitleLabel(source)}
      {source.captions.kind === "burned-in" && " có sẵn trong video."}</p>
    {native && <label className="auto-next">
      <input type="checkbox" checked={!!next && auto} disabled={!next} onChange={e => toggle(e.target.checked)} />
      Tự chuyển tập{!next && " · Đã đến tập cuối có thể xem"}
    </label>}
  </>;
}

function NativePlayer(props: Props) {
  const [ready, setReady] = useState(() => !accountOwner());
  useEffect(() => {
    if (!accountOwner()) return;
    let mounted = true;
    void syncAccount().finally(() => {
      if (mounted) setReady(true);
    });
    return () => {
      mounted = false;
    };
  }, []);
  return ready ? (
    <Video {...props} />
  ) : (
    <div className="screen" role="status">
      Đang tải mốc xem…
    </div>
  );
}
function Video({ storageKey, source: selected, poster, label, auto, onEnd }: Props) {
  // A navigation refresh can return the same source as a new object.
  // Only a new keyed player or an explicit retry should reload the media.
  const [source] = useState(selected);
  const captions = source.captions;
  const end = useRef(onEnd);
  useEffect(() => { end.current = onEnd; }, [onEnd]);
  const ref = useRef<HTMLVideoElement>(null);
  const [attempt, retry] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const ownerAtMount = accountOwner();
    let ready = false,
      lastWrite = 0,
      interacted = false;
    let restoring = false, failed = false;
    let completed = readProgress(storageKey)?.completed ?? false;
    let savedPosition = -1;
    let savedCompletion = completed;
    function store() {
      if (
        !v ||
        ownerAtMount !== accountOwner() ||
        !ready ||
        !interacted ||
        v.seeking ||
        !Number.isFinite(v.duration) ||
        v.duration <= 0
      )
        return;
      if (savedPosition === v.currentTime && savedCompletion === completed)
        return;
      savedPosition = v.currentTime;
      savedCompletion = completed;
      lastWrite = Date.now();
      saveProgress(storageKey, {
        positionSeconds: v.currentTime,
        durationSeconds: v.duration,
        updatedAt: lastWrite,
        completed,
      });
    }
    function start() {
      if (!v || failed) return;
      ready = true;
      setStatus("ready");
      if (auto && attempt === 0) void v.play().catch(() => {});
    }
    function metadata() {
      if (!v || failed || ready || restoring || v.error) return;
      const p = readProgress(storageKey);
      if (p && !p.completed && p.positionSeconds > 0) {
        restoring = true;
        v.currentTime = clampPosition(p.positionSeconds, v.duration);
        return;
      }
      start();
    }
    const play = () => {
      interacted = true;
      if (v.currentTime < 1) completed = false;
    };
    const seek = () => {
      if (restoring) {
        restoring = false;
        start();
        return;
      }
      completed = false;
      interacted = true;
      store();
    };
    const time = () => {
      if (!v.paused && Date.now() - lastWrite >= 15000) store();
    };
    const ended = () => {
      if (!ready || v.error || !v.ended || ownerAtMount !== accountOwner()) return;
      completed = true;
      interacted = true;
      store();
      end.current();
    };
    const error = () => {
      failed = true;
      ready = false;
      setStatus("error");
    };
    v.addEventListener("loadedmetadata", metadata);
    v.addEventListener("play", play);
    v.addEventListener("pause", store);
    v.addEventListener("seeked", seek);
    v.addEventListener("timeupdate", time);
    v.addEventListener("ended", ended);
    v.addEventListener("error", error);
    window.addEventListener("pagehide", store);
    const detach = attach(v, source, error);
    return () => {
      store();
      v.removeEventListener("loadedmetadata", metadata);
      v.removeEventListener("play", play);
      v.removeEventListener("pause", store);
      v.removeEventListener("seeked", seek);
      v.removeEventListener("timeupdate", time);
      v.removeEventListener("ended", ended);
      v.removeEventListener("error", error);
      window.removeEventListener("pagehide", store);
      detach();
    };
  }, [storageKey, source, attempt, auto]);
  return (
    <>
      <div className="screen">
        <video
          key={attempt}
          ref={ref}
          poster={poster}
          controls={status === "ready"}
          playsInline
          preload="metadata"
          aria-label={label}
        >
          {captions.kind === "webvtt" && (
            <track
              kind="subtitles"
              label={captions.label}
              srcLang={captions.language}
              src={captions.url} default
            />
          )}
        </video>
        {status === "loading" && (
          <span className="loading" role="status">
            Đang tải video…
          </span>
        )}
        {status === "error" && (
          <div className="player-error" role="alert">
            <h3>Không tải được video</h3>
            <button
              className="button secondary"
              onClick={() => {
                setStatus("loading");
                retry((x) => x + 1);
              }}
            >
              Thử lại
            </button>
          </div>
        )}
      </div>
      {status === "ready" && (
        <button
          className="text-btn"
          onClick={() => {
            if (ref.current) {
              ref.current.currentTime = 0;
              void ref.current.play().catch(() => {});
            }
          }}
        >
          <RotateCcw size={14} />
          Xem lại từ đầu
        </button>
      )}
    </>
  );
}
